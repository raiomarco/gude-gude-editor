import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conferirPerfil, flagsRTX, flagsSwiftShader } from "./perfil.mjs";

const [modo, dir] = process.argv.slice(2);
assert(["pixels", "ganho"].includes(modo));
const pixels = modo === "pixels", pasta = resolve(dir);
const perfil = process.env.GUDE_RTX4_PERFIL;
assert(["a", "b"].includes(perfil));
const log = d => console.log(JSON.stringify({ modo, perfil, ...d }));
const nomes = pixels ? ["canhoes-cruzados", "canhoes-16"] : ["canhoes-cruzados", "canhoes-16", "canhoes-198"];
const trocar = (s, de, para) => { assert(s.includes(de), de); return s.replace(de, para); };
const mime = {html: "text/html", js: "text/javascript", svg: "image/svg+xml"};
const pistas = Object.fromEntries(nomes.map((nome, i) => [
  nome, JSON.parse(readFileSync(join(pasta, "bancada", i ? "pistas-estresse" : "pistas-teste", nome + ".json"))),
]));

function instrumentar(s) {
  s = trocar(s, "function avisarChoquesNoAr(an, arrastando = false) {", "$&\n  const relogioDaFita = window.f92?.agora;");
  s = trocar(s, "  const agora = performance.now();", "  const agora = relogioDaFita ?? performance.now();");
  s = trocar(s, "function choquesDosCanhoes(p) {", `function choquesDosCanhoes(p) {
    const t = performance.now();
    try { return calcularChoquesDaFita(p); }
    finally { window.f92?.recalculos.push(performance.now() - t); }
  }
  function calcularChoquesDaFita(p) {`);
  s = trocar(s, "  ctx.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);", `$&
  window.f92.camera = [cam.x, cam.y, cam.zoom, ...ctx.getTransform().toFloat64Array()];`);
  s = trocar(s, "function desenharChoquePossivel(ctx, q, z) {", "$&\n  window.f92.avisosPintados++;");
  return s + `
window.f92 = {
  abrirDefinicao, abrirEditor, areaLivre, blocoEm, paraTela, quadro, recalculos: [], avisosPintados: 0,
  arraste: () => arraste && {tipo: arraste.tipo, principal: arraste.principal},
  custo: ms => { msDosEncontros = ms; },
};`;
}

const servidor = createServer((req, res) => {
  const [, lado, arquivo] = new URL(req.url, "http://127.0.0.1").pathname.match(/^\/([abcd])\/([\w./-]+)$/) || [];
  if (!arquivo || arquivo.split("/").includes("..")) return res.writeHead(404).end();
  try {
    const corpo = readFileSync(join(pasta, lado, arquivo));
    res.setHeader("Content-Type", mime[arquivo.split(".").at(-1)] || "application/octet-stream");
    res.end(arquivo === "editor.js" ? instrumentar(corpo.toString()) : corpo);
  } catch (erro) {
    if (erro.code !== "ENOENT") console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + servidor.address().port;
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));

let browser;
try {
  browser = await chromium.launch({ executablePath: fileURLToPath(new URL("chromium.sh", import.meta.url)), headless:false,
    args: ["--ozone-platform=x11", "--window-size=1366,800", "--no-proxy-server",
      ...(perfil === "a" ? flagsRTX : flagsSwiftShader)] });
  const inicial = await browser.newPage();
  const cdp = await browser.newBrowserCDPSession();
  const memory = execFileSync("systemctl", ["--user", "show", process.env.F92_SCOPE + ".scope", "-p", "MemoryMax", "--value"], {encoding:"utf8"}).trim();
  assert.equal(memory, "4294967296");
  log({chromium:browser.version(), cpu:pixels ? 1 : 4, memory, ...await conferirPerfil(cdp, perfil)});
  await inicial.close();

  for (const lados of ["ab", "cd"]) for (const nome of nomes) {
    const [base, candidata] = lados;
    const pares = nome === "canhoes-198" ? 3 : 7;
    if (process.env.F92_LADOS && process.env.F92_LADOS !== lados) continue;
    if (process.env.F92_PISTA && process.env.F92_PISTA !== nome) continue;
    for (const dpr of pixels ? [1, 2] : [1]) for (const custo of pixels ? [2, 9] : [9]) {
      for (let rodada = 0; rodada < (pixels ? 1 : pares); rodada++) {
        const dados = {}, ordem = rodada % 2 ? ["aa", "b", "a"] : ["a", "b", "aa"];
        const registrar = async (tomada, lado, extra) => {
          const renderer = await conferirPerfil(cdp, perfil);
          const resultado = await provar(lado, nome, dpr, custo);
          const { imagem, ...medidas } = resultado;
          if (imagem && process.env.F94_PNG && tomada !== "extra" && custo === 9 && nome === "canhoes-16") {
            const destino = join(pasta, "logs", "imagens", `${lados}-dpr${dpr}-${tomada}.png`);
            writeFileSync(destino, Buffer.from(imagem, "base64"));
          }
          log({nome, lados, dpr, custo, rodada, ordem, tomada, extra, renderer, ...medidas});
          return medidas;
        };
        for (const tomada of ordem) dados[tomada] = await registrar(tomada, tomada === "b" ? candidata : base);
        if (pixels) {
          const canonico = ({alvo, quadros}) => ({alvo, quadros:quadros.map(({rgba, ...q}) => q)});
          const ref = canonico(dados.a);
          assert.deepStrictEqual(canonico(dados.aa), ref, "Câmera, posição ou avisos divergem no A/A");
          assert.deepStrictEqual(canonico(dados.b), ref, "Câmera, posição ou avisos divergem na candidata");
          const conjuntos = dados.a.quadros.map((q, i) => [q.rgba, dados.aa.quadros[i].rgba]);
          const procurar = () => dados.b.quadros.flatMap((q, i) => conjuntos[i].includes(q.rgba) ? [] : [i]);
          let falta = procurar();
          for (let extra = 1; (falta.length || (extra > 1 && extra <= 30)) && extra <= 300; extra++) {
            const resultado = await registrar("extra", base, extra);
            assert.deepStrictEqual(canonico(resultado), ref, "Câmera, posição ou avisos divergem em tomada extra");
            resultado.quadros.forEach((q, i) => conjuntos[i].push(q.rgba));
            falta = procurar();
          }
          const variantes = conjuntos.flatMap((hashes, i) => {
            const frequencias = Object.fromEntries([...new Set(hashes)].map(hash => [hash, hashes.filter(h => h === hash).length]));
            return Object.keys(frequencias).length > 1 || falta.includes(i)
              ? [{quadro: dados.b.quadros[i].rotulo, candidata: dados.b.quadros[i].rgba, frequencias}] : [];
          });
          log({tipo:"conjunto-base", nome,lados,dpr,custo,quadros:ref.quadros.length,variantes,falta});
          assert.deepEqual(falta, [], "Há quadro fora do conjunto da base em 300 tomadas extras");
        }
      }
    }
  }
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}

async function provar(lado, nome, dpr, custo) {
  const contexto = await browser.newContext({viewport:{width:1280, height:720}, deviceScaleFactor:dpr, reducedMotion:"reduce"});
  const erros = [];
  const pesada = !pixels && nome === "canhoes-198";
  try {
    await contexto.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await contexto.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    const pagina = await contexto.newPage();
    pagina.on("pageerror", e => erros.push(String(e)));
    const cdpPagina = await contexto.newCDPSession(pagina);
    const endereco = `${origem}/${lado}/index.html${process.env.F93_WORKER === "1" ? "?worker=1" : ""}`;
    for (let tentativa = 0; ; tentativa++) {
      try {
        await pagina.goto(endereco, {waitUntil:"load"});
        await pagina.waitForFunction(() => !!window.f92, undefined, {polling:25, timeout:30000});
        break;
      } catch (erro) {
        if (tentativa || erro.name !== "TimeoutError") throw erro;
        log({tipo:"retomada-modulo", lado, nome, dpr, custo, erros:[...erros]});
        erros.length = 0;
      }
    }
    const alvo = await pagina.evaluate(async def => {
      await document.fonts.ready;
      const { f92, editorDeCima: ed } = window;
      f92.abrirEditor({aoMostrarInicio() {}});
      f92.agora = 500;
      f92.abrirDefinicao(def);
      document.querySelector("#ed-atalhos").hidden = true;
      document.querySelector("#ed-ima").checked = false;
      const r = document.querySelector("#ed-tela").getBoundingClientRect();
      const {pista, choques} = ed.analise;
      if (!choques?.length) throw Error("A pista precisa abrir com avisos.");
      const ids = new Set(choques.flatMap(c => [c.a.bloco, c.b.bloco]));
      for (const b of pista.blocos.filter(b => ids.has(b.id))) {
        const {x1, y1, x2, y2} = b.caixa, x = (x1 + x2) / 2, y = (y1 + y2) / 2;
        Object.assign(ed.cam, {x, y, zoom:0.27});
        const area = f92.areaLivre();
        for (const wx of [x, x1 + (x2 - x1) * .35, x1 + (x2 - x1) * .65]) {
          for (const wy of [y, y1 + (y2 - y1) * .35, y1 + (y2 - y1) * .65]) {
            const [sx, sy] = f92.paraTela(wx, wy);
            if (sx > area.x1 + 70 && sx < area.x2 - 95 && sy > area.y1 + 60 && sy < area.y2 - 100 && f92.blocoEm(wx, wy) === b.id) {
              return {id:b.id, x:Math.round(r.left + sx), y:Math.round(r.top + sy), pisos:pista.pisos.length, canhoes:pista.canhoes.length};
            }
          }
        }
      }
      throw Error("Nenhum canhão com aviso acessível.");
    }, pistas[nome]);

    await cdpPagina.send("Emulation.setCPUThrottlingRate", {rate:pixels ? 1 : 4});
    const capturar = (rotulo, agora) => pagina.evaluate(async ({rotulo, agora, custo, pixels, alvo}) => {
      const { f92, editorDeCima: ed } = window;
      const tela = document.querySelector("#ed-tela");
      const c = f92.leitura ??= document.createElement("canvas");
      const g = c.getContext("2d", {willReadFrequently:true});
      const w = pixels ? tela.width : 1, h = pixels ? tela.height : 1;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      f92.agora = agora;
      f92.custo(custo);
      f92.camera = null;
      f92.avisosPintados = 0;
      f92.recalculos.length = 0;
      const t = performance.now();
      f92.quadro(agora);
      const quadroMs = performance.now() - t;
      g.clearRect(0, 0, w, h);
      g.drawImage(tela, 0, 0);
      const rgba = g.getImageData(0, 0, w, h);
      const sincronizadoMs = performance.now() - t;
      if (!f92.camera) throw Error("Quadro sem transformação efetiva.");
      const peca = ed.rascunho.blocos.find(b => b.id === alvo.id);
      const estado = {rotulo, camera:f92.camera, w:tela.width, h:tela.height, posicao:[peca.x, peca.y],
        recalculos:f92.recalculos.length, pintados:f92.avisosPintados};
      if (!pixels) return {...estado, quadroMs, sincronizadoMs, choquesMs:f92.recalculos[0]};
      const ana = ed.analise;
      const sha = async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
      const avisos = JSON.stringify([ana.choques, ana.avisos.filter(q => q.choque)], (_, v) =>
        typeof v === "number" && (Object.is(v, -0) || !Number.isFinite(v)) ? {numero:Object.is(v,-0) ? "-0" : String(v)} : v);
      return {...estado, avisos:await sha(new TextEncoder().encode(avisos)), rgba:await sha(rgba.data)};
    }, {rotulo, agora, custo, pixels, alvo});

    let imagem;
    const quadros = pesada ? [] : [await capturar("abertura", 500)];
    await pagina.mouse.move(alvo.x, alvo.y);
    await pagina.keyboard.down("Shift");
    await pagina.mouse.down();
    assert.deepStrictEqual(await pagina.evaluate(() => window.f92.arraste()), {tipo:"mover", principal:alvo.id});
    if (!pesada) quadros.push(await capturar("pressionado", 532));
    const inicioDoArrasto = await pagina.evaluate(id => {
      const peca = window.editorDeCima.rascunho.blocos.find(b => b.id === id);
      return [peca.x, peca.y];
    }, alvo.id);
    const passos = pixels ? 12 : pesada ? 1 : 10;
    for (let i = 0; i < passos; i++) {
      await pagina.mouse.move(alvo.x + 12 + 4 * i, alvo.y + ((i % 6) - 2) * 9);
      quadros.push(await capturar(`movimento-${i + 1}`, 680 + (pixels ? 70 : 160) * i));
      if (pixels && nome === "canhoes-16" && custo === 9 && i === 3) {
        imagem = await pagina.evaluate(() => window.f92.leitura.toDataURL("image/png").split(",")[1]);
      }
    }
    if (pesada) await cdpPagina.send("Emulation.setCPUThrottlingRate", {rate:1});
    await pagina.mouse.up();
    await pagina.keyboard.up("Shift");
    if (!pesada) quadros.push(await capturar("soltura", 2590), await capturar("depois", 2760));
    assert(quadros.some(q => q.pintados > 0), "Nenhum choque pintado.");
    if (pesada) assert.notDeepEqual(quadros[0].posicao, inicioDoArrasto, "A peça não se moveu.");
    else assert(new Set(quadros.map(q => q.posicao.join(","))).size >= 5, "A peça não se moveu.");
    assert(quadros.filter(q => q.rotulo.startsWith("movimento") && q.recalculos === 1).length >= (pixels ? 5 : passos));
    assert.equal(quadros[0].w, 1280 * dpr);
    assert.deepStrictEqual(erros, []);
    return {alvo, quadros, imagem};
  } finally {
    await contexto.close();
  }
}
