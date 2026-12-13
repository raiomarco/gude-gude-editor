import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { densa } from "./densas.mjs";
import { compararImagem } from "./bancada295/bancada/rodada-v2.9/comparar-imagem.mjs";
const rtx=process.argv[4]==="rtx",cpu=rtx?1:4;

const [modo, dir] = process.argv.slice(2);
assert(["pixels", "ganho"].includes(modo));
const pixels = modo === "pixels", pasta = resolve(dir);
const log = d => console.log(JSON.stringify({ modo, ...d }));
const nomes = ["canhoes-cruzados", "canhoes-16","canhoes-198"];
const trocar = (s, de, para) => { assert(s.includes(de), de); return s.replace(de, para); };
const mime = {html: "text/html", js: "text/javascript", svg: "image/svg+xml"};
const pistas = Object.fromEntries(nomes.map((nome, i) => [
  nome, JSON.parse(readFileSync(join(pasta, "bancada", i ? "pistas-estresse" : "pistas-teste", nome + ".json"))),
]));

pistas.b16=densa(16); pistas.b64=densa(64);
function instrumentar(s) {
  s=trocar(s,"function reanalisarRapido(", "function medirRapido(");
  s+='\nfunction reanalisarRapido(...args){const t=performance.now(); try{return medirRapido(...args)}finally{window.f92.rapido=performance.now()-t}}';
  const extra = s.includes("function choquesDosCanhoes(p, gesto)")?", gesto":"";

  s = trocar(s, "function avisarChoquesNoAr(an, arrastando = false"+extra+") {", "$&\n  const relogioDaFita = window.f92?.agora;");
  s = trocar(s, "  const agora = performance.now();", "  const agora = relogioDaFita ?? performance.now();");
  s = trocar(s, "function choquesDosCanhoes(p"+extra+") {", `function choquesDosCanhoes(p${extra}) {
    const t = performance.now();
    try { return calcularChoquesDaFita(p${extra}); }
    finally { window.f92?.recalculos.push(performance.now() - t); }
  }
  function calcularChoquesDaFita(p${extra}) {`);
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
  const [, lado, arquivo] = new URL(req.url, "http://127.0.0.1").pathname.match(/^\/([abcde])\/([\w./-]+)$/) || [];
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
  const args=rtx?["--enable-gpu","--use-gl=angle","--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE","--disable-vulkan-surface"]:["--disable-gpu","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"];
  browser=await chromium.launch({executablePath:process.env.R5_LAUNCHER,headless:false,args:["--ozone-platform=x11","--window-size=1366,800",...args]});
  const cdp=await browser.newBrowserCDPSession();
  const {gpu}=await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert.match(renderer,rtx?/ANGLE \(NVIDIA, Vulkan/:/SwiftShader/i);
  for(const k of ["2d_canvas","rasterization"])assert.equal(gpu.featureStatus[k],rtx?"enabled":"disabled_software");
  const memory=execFileSync("systemctl",["--user","show",process.env.R5_SCOPE+".scope","-p","MemoryMax","--value"],{encoding:"utf8"}).trim();
  assert.equal(memory,"4294967296");
  log({renderer,memory,cpu});
  for(const nome of Object.keys(pistas)) {
    if(process.env.FILTRO&&!new RegExp(process.env.FILTRO).test(nome))continue;
    const botao=nome.startsWith("b"),base=botao?"c":"b",alvo=botao?"e":"d";
    for(const dpr of pixels?[1,2]:[1])for(const custo of pixels?[2,9]:[9]){
      const meta={nome,dpr,custo,rtx};
      if(pixels) {
        let candidata;
        for(const ref of [base,"a"]){
          const bloqueadas=new Set();
          await compararImagem({nomes:[alvo],minimo:rtx?5:2,rtx,bloqueadas,emitir:o=>log({...meta,ref,...o}),
            tomar:async id=>{
              const r=id==="base"?await provar(ref,nome,dpr,custo):candidata??=await provar(alvo,nome,dpr,custo);
              log({...meta,ref,id,...r});
              return r.quadros.map(({rgba,...q})=>({hash:rgba,estado:JSON.stringify(q)}));
            }});
          assert.equal(bloqueadas.size,0);
        }
      } else {
        for(let rodada=0;rodada<Number(process.env.N??5);rodada++){
          let estado;
          for(const id of [["base","nova","aa"],["aa","nova","base"],["nova","aa","base"],["base","aa","nova"],["aa","base","nova"],["nova","base","aa"]][rodada%6]){
            const lado=id==="nova"?alvo:id==="v295"?"a":base;
            const r=await provar(lado,nome,dpr,custo);
            log({...meta,rodada,id,...r});
            const atual=r.quadros.map(({quadroMs,sincronizadoMs,choquesMs,rapido,...q})=>q);
            estado??=atual;assert.deepStrictEqual(atual,estado);
          }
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
  try {
    await contexto.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await contexto.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    const pagina = await contexto.newPage();
    pagina.on("pageerror", e => erros.push(String(e)));
    await (await contexto.newCDPSession(pagina)).send("Emulation.setCPUThrottlingRate", {rate:pixels ? 1 : cpu});
    await pagina.goto(`${origem}/${lado}/index.html`, {waitUntil:"load"});
    await pagina.waitForFunction(() => !!window.f92, undefined, {polling:25});
    await pagina.bringToFront();
    assert.equal(await pagina.evaluate(()=>document.visibilityState),"visible");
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
      if (!pista.botoes.length && !choques?.length) throw Error("A pista precisa abrir com avisos.");
      const ids = new Set(pista.botoes.length?[pista.botoes[0].bloco]:choques.flatMap(c => [c.a.bloco, c.b.bloco]));
      for (const b of pista.blocos.filter(b => ids.has(b.id))) {
        const {x1, y1, x2, y2} = b.caixa, x = (x1 + x2) / 2, y = (y1 + y2) / 2;
        Object.assign(ed.cam, {x, y, zoom:0.27});
        const area = f92.areaLivre();
        for (const wx of [x, x1 + (x2 - x1) * .35, x1 + (x2 - x1) * .65]) {
          for (const wy of [y, y1 + (y2 - y1) * .35, y1 + (y2 - y1) * .65]) {
            const [sx, sy] = f92.paraTela(wx, wy);
            if (sx > area.x1 + 70 && sx < area.x2 - 95 && sy > area.y1 + 60 && sy < area.y2 - 100 && f92.blocoEm(wx, wy) === b.id) {
              return {id:b.id, x:Math.round(r.left + sx), y:Math.round(r.top + sy), pisos:pista.pisos.length, canhoes:pista.canhoes.length,botoes:pista.botoes.length,paredes:pista.paredes.length};
            }
          }
        }
      }
      throw Error("Nenhum canhão com aviso acessível.");
    }, pistas[nome]);

    const capturar = (rotulo, agora) => pagina.evaluate(async ({rotulo, agora, custo, pixels, alvo}) => {
      const { f92, editorDeCima: ed } = window;
      const tela = document.querySelector("#ed-tela");
      const c = f92.leitura ??= document.createElement("canvas");
      const g = c.getContext("2d", {willReadFrequently:true});
      const w = pixels ? tela.width : 1, h = pixels ? tela.height : 1;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      f92.agora = agora;
      f92.custo(custo);
      f92.camera = null; f92.rapido=null;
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
      estado.chapados=ed.analise.pista.botoes.map(b=>b.naParede);
      const ana = ed.analise;
      const sha = async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
      const avisos = JSON.stringify([ana.choques, ana.avisos.filter(q => q.choque)], (_, v) =>
        typeof v === "number" && (Object.is(v, -0) || !Number.isFinite(v)) ? {numero:Object.is(v,-0) ? "-0" : String(v)} : v);
      estado.avisos=await sha(new TextEncoder().encode(avisos));
      if(!pixels)return {...estado,quadroMs,sincronizadoMs,choquesMs:f92.recalculos[0],rapido:f92.rapido};
      return {...estado,rgba:await sha(rgba.data)};
    }, {rotulo, agora, custo, pixels, alvo});

    const quadros = [await capturar("abertura", 500)];
    await pagina.mouse.move(alvo.x, alvo.y);
    await pagina.keyboard.down("Shift");
    await pagina.mouse.down();
    assert.deepStrictEqual(await pagina.evaluate(() => window.f92.arraste()), {tipo:"mover", principal:alvo.id});
    quadros.push(await capturar("pressionado", 532));
    const passos = pixels ? 12 : 8;
    for (let i = 0; i < passos; i++) {
      await pagina.mouse.move(alvo.x + 12 + 4 * i, alvo.y + ((i % 6) - 2) * 9);
      quadros.push(await capturar(`movimento-${i + 1}`, 680 + (pixels ? 70 : 160) * i));
    }
    await pagina.mouse.up();
    await pagina.keyboard.up("Shift");
    quadros.push(await capturar("soltura", 2590));
    if(!alvo.botoes)quadros.push(await capturar("depois", 2760));
    assert(alvo.botoes || quadros.some(q => q.pintados > 0), "Nenhum choque pintado.");
    assert(new Set(quadros.map(q => q.posicao.join(","))).size >= 5, "A peça não se moveu.");
    assert(quadros.filter(q => q.rotulo.startsWith("movimento") && q.recalculos === 1).length >= (pixels ? 5 : passos));
    assert.equal(quadros[0].w, 1280 * dpr);
    assert.deepStrictEqual(erros, []);
    if(alvo.botoes)assert(new Set(quadros.map(q=>q.chapados.join())).size>=2);
    return {alvo, quadros};
  } finally {
    await contexto.close();
  }
}
