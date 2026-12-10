import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";
import {createServer} from "node:http";
import {homedir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {conferirPerfil, flagsRTX, flagsSwiftShader} from "./perfil.mjs";
import {instalarSonda} from "./sonda.mjs";
import {relogio} from "../refs/bancada/rodada-v2.9/pagina.mjs";

const {chromium} = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const catalogo = JSON.parse(readFileSync(new URL("../pistas.json", import.meta.url)));
const [modo, etapa, quantidade, terceiro = "d"] = process.argv.slice(2);
assert(["pixels","tempos"].includes(modo));
let comSonda = etapa === "sonda", sondaLeve = false;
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
  if (comSonda && nome === "externo.js") {
    fonte = fonte.replace("const opcoes = opcoesDaSimulacaoDoTeste();\n    const motor",
      'const opcoes = opcoesDaSimulacaoDoTeste();\n    window.f91Sonda.marcar("opcoes", opcoes);\n    const motor');
    fonte = fonte.replace("await motor.pronto;", 'await motor.pronto; window.f91Sonda.marcar("worker-pronto", motor.sim.passos);');
    fonte = fonte.replace("function quadro(agora) {", '$&\n  window.f91Sonda.marcar("raf", Boolean(teste.sim));');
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
    "$&\n  if (ctx.canvas.id === 'teste-tela') window.f91CapturarCamera(cam);"
    + (comSonda ? "\n  if (ctx.canvas.id === 'teste-tela') window.f91Sonda.desenhar(d, sim, fracao, agora);" : "")
    + (sondaLeve ? "\n  if (ctx.canvas.id === 'teste-tela') window.f91MetaQuadro = {limparSuperficie: d.limparSuperficie, rasterDeCobertura: d.rasterDeCobertura, esperou: window.testeDoEditor.motor?.esperouEmCorrida, fracao, agora};" : ""));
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
    const referente = nome === "f91.mjs" ? new URL(comSonda ? "pagina-sonda.mjs" : sondaLeve ? "pagina-leve.mjs" : etapa === "base" ? "pagina-prefixo.mjs" : "pagina.mjs", import.meta.url) : new URL("../" + dir + "/" + nome, import.meta.url);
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
const perfil = process.env.GUDE_RTX2_PERFIL ?? "a";
assert(["a", "b"].includes(perfil));
const renderer = () => conferirPerfil(cdpPerfil, perfil);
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
    if (comSonda) await page.addInitScript({content:(instalarSonda.toString()) + "\ninstalarSonda();"});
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
const base = "c", candidata = "d";
const def = catalogo.find(x => x.id === "cima1").def;
const alvo = {dpr:2,custo:2,modo:"3d",worker:true,fimDaPista:false};
const versoes = {c:"fbe895713ca1d4327ae7a0debdc2e9db6a1837b2",d:"b514e0a6e8d1a8e2336cceabc35e691ee859b4d6"};
async function medir(dir, numero, opcao = alvo, tipo = "tomada") {
  const {dados} = await tomar(dir, def, opcao);
  const quadro = dados[30];
  if (tipo === "tomada") {
    assert.equal(dados.length, etapa === "base" ? 31 : 43);
    assert.equal(quadro.fase, "recomeçar/0");
    assert.deepEqual(quadro.camera, [1651.859, 1738.898, 0.48]);
    assert.equal(quadro.checkpoint, 0);
    assert.equal(quadro.passos, 0);
  }
  if (comSonda) {
    const {estado, comandos, eventos} = quadro.sonda;
    writeFileSync(new URL("../logs/sonda-" + etapa + "-" + dir + "-" + numero + ".json", import.meta.url),
      JSON.stringify({estado, comandos, eventos}));

    delete quadro.sonda.estado;
    delete quadro.sonda.comandos;
    delete quadro.sonda.eventos;
  }
  if (comSonda || sondaLeve) {
    writeFileSync(new URL("../logs/rgba-" + etapa + "-" + dir + "-" + numero + ".bin.gz", import.meta.url),
      Buffer.from(quadro.dadosComprimidos, "base64"));
    delete quadro.dadosComprimidos;
  }
  log({tipo, etapa, numero, dir, versao:versoes[dir], ...opcao, quadro, dados});
}
try {
  const flags = perfil === "a" ? flagsRTX : flagsSwiftShader;
  browser = await chromium.launch({executablePath:fileURLToPath(new URL("chromium.sh", import.meta.url)), headless:false,
    args:["--ozone-platform=x11", "--window-size=1366,800", "--no-proxy-server", ...flags]});
  const inicial = await browser.newPage();
  cdpPerfil = await browser.newBrowserCDPSession();
  await renderer();
  await inicial.close();
  log({tipo:"ambiente", etapa, chromium:browser.version(), ...await renderer()});
  if (etapa.startsWith("historico")) {
    historico: for (const dpr of [1,2]) for (const custo of [2,9]) for (const visual of ["3d","simples"]) for (const worker of [false,true]) {
      const opcao = {dpr,custo,modo:visual,worker,fimDaPista:false};
      const caso = dpr === 2 && custo === 2 && visual === "3d" && worker;
      comSonda = caso && etapa === "historico-sonda";
      sondaLeve = caso && etapa === "historico-leve";
      const terceira = caso ? terceiro : candidata;
      assert([base,candidata].includes(terceira));
      for (const [i,dir] of [base,base,terceira].entries()) await medir(dir,i + 1,opcao,caso ? "tomada" : "preparo");
      if (caso) break historico;
    }
  } else if (etapa === "rgba-sem-worker") {
    sondaLeve = true;
    await medir(base, 1, {...alvo, worker:false});
  } else {
    for (let numero = 1; numero <= Number(quantidade); numero++) {
      const lados = etapa === "base"
        ? (numero % 10 ? [base] : [base,candidata])
        : (numero % 2 ? [base,candidata] : [candidata,base]);
      for (const dir of lados) await medir(dir,numero);
    }
  }
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
