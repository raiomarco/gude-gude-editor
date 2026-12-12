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
const [modo, filtro = "cima1|cima4|tudo-caro", dprs = "1,2"] = process.argv.slice(2);
assert(["pixels","tempos"].includes(modo));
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
  if (modo === "pixels" && nome === "desenho.js") return fonte
    .replace("agora - d.inicioDoQuadro > TEMPO_DOS_LADRILHOS", "window.r5Custo > TEMPO_DOS_LADRILHOS")
    .replace("performance.now() - (d.inicioDoQuadro ?? agora) < TEMPO_DOS_LADRILHOS / 2", "window.r5Custo < TEMPO_DOS_LADRILHOS / 2")
    .replace(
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
let browser, cdpPerfil;
const perfil = process.env.GUDE_RTX3_PERFIL ?? "a";
assert(["a", "b"].includes(perfil));
const renderer = () => conferirPerfil(cdpPerfil, perfil);
async function tomar(dir, def, opcao) {
  opcao = { ...opcao, worker: dir === "d" && (opcao.worker ?? modo === "tempos") };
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
    const endereco = url + "/" + dir + "/index.html" + (opcao.worker ? "?worker=1" : "");
    for (let tentativa = 0; ; tentativa++) {
      try {
        await page.goto(endereco, {waitUntil:"commit"});
        await page.waitForFunction(() => Boolean(window.f91 && window.testeDoEditor),
          undefined, {polling:20,timeout:30000});
        break;
      } catch (erro) {
        if (tentativa || erro.name !== "TimeoutError") throw erro;
        log({tipo:"retomada-modulo",dir,pista:def.nome,...opcao,erros:[...erros]});
        erros.length = 0;
      }
    }
    if (process.env.F91_REDE) console.error("Módulo do Testar disponível");
    const dados = await page.evaluate(async ({def, opcao, modo}) => {
      await document.fonts.ready;
      window.f91CapturarCamera = ({x,y,zoom}) => { window.f91Camera = [x,y,zoom]; };
      const {pixels, tempos} = await import("./f91.mjs");
      return (modo === "pixels" ? pixels : tempos)({def: structuredClone(def), ...opcao});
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
  const headless = false;
  const flags = perfil === "a" ? flagsRTX : flagsSwiftShader;
  browser = await chromium.launch({executablePath:fileURLToPath(new URL("chromium.sh", import.meta.url)), headless,
    args:["--ozone-platform=x11", "--window-size=1366,800", "--no-proxy-server", ...flags]});
  const inicial = await browser.newPage();
  cdpPerfil = await browser.newBrowserCDPSession();
  await renderer();
  await inicial.close();
  log({tipo:"ambiente", modo, headless, chromium:browser.version(), cpu:modo === "tempos" ? 4 : 1, ...await renderer()});
  for (const [base, candidata] of [["c","d"]]) {
    if (process.env.F91_LADOS && process.env.F91_LADOS !== base + candidata) continue;
    for (const {id, def} of catalogo.filter(x => new RegExp("^(?:" + filtro + ")$").test(x.id))) {
      if (modo === "pixels") {
        const pistaGrande = id !== "cima1";
        for (const dpr of dprs.split(",").map(Number)) for (const custo of [2,9]) {
          const fimDaPista = pistaGrande && !(base === "a" && id === "cima4" && dpr === 1);
          for (const visual of pistaGrande ? ["3d"] : ["3d","simples"]) for (const worker of base === "a" ? [false] : [false,true]) {
            const opcao = {dpr,custo,modo:visual,worker,fimDaPista};
            const a = await tomar(base,def,opcao);
            const aa = await tomar(base,def,opcao);
            const b = await tomar(candidata,def,opcao);
            const semRGBA = ({rgba, ...quadro}) => quadro;
            const estado = a.dados.map(semRGBA);
            assert.deepEqual(aa.dados.map(semRGBA), estado, "Câmera ou estado divergente no A/A");
            assert.deepEqual(b.dados.map(semRGBA), estado, "Câmera ou estado divergente na candidata");
            const conjuntos = a.dados.map((q,i) => [q.rgba, aa.dados[i].rgba]);
            const localizar = () => b.dados.flatMap((q,i) => conjuntos[i].includes(q.rgba) ? [] : [i]);
            let falta = localizar();
            for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {
              const controle = await tomar(base,def,opcao);
              assert.deepEqual(controle.dados.map(semRGBA), estado, "Câmera ou estado divergente na repetição");
              const hashes = controle.dados.map(q=>q.rgba);
              hashes.forEach((h,i)=>conjuntos[i].push(h));
              log({tipo:"base-extra",base,id,...opcao,extra,hashes});
              falta = localizar();
            }
            const variantes = conjuntos.flatMap((hashes,i)=>{
              const frequencias = {};
              for (const hash of hashes) frequencias[hash] = (frequencias[hash] ?? 0) + 1;
              return Object.keys(frequencias).length > 1 || falta.includes(i)
                ? [{quadro:i+1,candidata:b.dados[i].rgba,frequencias}] : [];
            });
            log({tipo:"pixels",base,candidata,id,...opcao,a,aa,b,variantes,falta,quadros:estado.length});
            assert.deepEqual(falta, [], "RGBA fora do conjunto da base");
          }
        }
      } else {
        const pares = [];
        for (let par = 0; par < Number(process.env.F91_PARES ?? 5); par++) {
          const ordem = par % 2 ? ["aa","b","a"] : ["a","b","aa"];
          const tomadas = {};
          for (const lado of ordem) tomadas[lado] = await tomar(lado === "b" ? candidata : base, def, {dpr:1,amostras:Number(process.env.F91_AMOSTRAS ?? 3)});
          log({tipo:"tempo", base,candidata,id,par,ordem,...tomadas});
          for (const acao of ["bandeira", "recomeçar"]) {
            const [a,b,aa] = ["a","b","aa"].map(lado => mediana(tomadas[lado].dados.filter(m => m.acao === acao).map(m => m.quadro)));
            pares.push({acao, base:(a+aa)/2,candidata:b,ganho:(a+aa)/2-b,aa:Math.abs(a-aa)});
          }
        }
        for (const acao of ["bandeira", "recomeçar"]) {
          const casos = pares.filter(p => p.acao === acao);
          const resumo = Object.fromEntries(["base","candidata","ganho","aa"].map(k => [k, mediana(casos.map(p => p[k]))]));
          const acimaAA = resumo.ganho > resumo.aa && casos.filter(p => p.ganho > p.aa).length > casos.length/2;
          log({tipo:"resumo", comparacao:base+candidata,id,acao,pares:casos,resumo,acimaAA});
        }
      }
    }
  }
  if (!ganhosConfirmados) process.exitCode = 3;
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
