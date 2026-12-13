import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { bandeiras } from "./bandeiras.mjs";
import { readFileSync } from "node:fs";
const t = process.argv[2];
const { chromium } = await import(join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const cache = new Map();
const versoes = ["b340a53", "ac0b1d2", "dda352a", "a174470", "e3722c9"];
const tipos = { js: "text/javascript", html: "text/html", json: "application/json", svg: "image/svg+xml", woff2: "font/woff2" };
function carregar(ref, arquivo) {
  const chave = ref + ":" + arquivo;
  if (cache.has(chave)) return cache.get(chave);
  let corpo = execFileSync("git", ["show", chave], { maxBuffer: 8e6, stdio: ["ignore", "pipe", "ignore"] });
  if (arquivo === "editor.js") corpo = corpo.toString() + "\nwindow.editar = abrirDefinicao;";
  if (arquivo === "externo.js") corpo = corpo.toString()
    .replace('import("./rapier2d-compat-0.14.0.es.js")', 'window.espera.then(() => import("./rapier2d-compat-0.14.0.es.js"))')
    .replace("const sim = criarSimulacao(RAPIER,", "window.mundos++; const sim = criarSimulacao(RAPIER,")
    .replace("function desenharSimples(sim, fracao, dpr, agora) {", "$&\n  if (teste.sim) window.pinturas.push({...teste.cam});")
    .replace("desenharQuadro(teste.desenho, ctx, teste.cam,", "window.pinturas.push({...teste.cam}); desenharQuadro(teste.desenho, ctx, teste.cam,")
    + "\nwindow.iniciar = aoTestar;";
  cache.set(chave, corpo);
  return corpo;
}
function preparar(caso) {
  const fila = new Map();
  let id = 0;
  window.requestAnimationFrame = f => { fila.set(++id, f); return id; };
  window.cancelAnimationFrame = i => fila.delete(i);
  window.quadro = () => {
    const callbacks = [...fila.entries()];
    for (const [i,f] of callbacks) if (fila.delete(i)) f(5000);
    return callbacks.filter(([,f]) => f.name === "quadro").length;
  };
  performance.now = () => 5000;
  Math.random = () => 0.35;
  window.pinturas = [];
  window.mundos = 0;
  window.espera = new Promise(ok => window.soltar = ok);
  window.el = id => document.getElementById(id);
  window.situacao = () => {
    const c = el("teste-situacao");
    return { erro: !!testeDoEditor.erro, aviso: c.checkVisibility() ? c.innerText.split("\n")[0] : null,
      callbacks: [...fila.values()].filter(f => f.name === "quadro").length, mundos, desenhos: pinturas.length };
  };
  if (caso === "wasm") delete globalThis.WebAssembly;
  const obter = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    if (this.id === "teste-tela" && caso === "canvas") return null;
    return obter.apply(this, args);
  };
  const perdeu = CanvasRenderingContext2D.prototype.isContextLost;
  CanvasRenderingContext2D.prototype.isContextLost = function () {
    return (this.canvas.id === "teste-tela" && !!window.perdido) || perdeu.call(this);
  };
}
async function cena(browser, ref, caso, pista = "reta", pontos = [[2900,0]], dpr = 1) {
  const p = await browser.newPage({viewport:{width:1200,height:800}, deviceScaleFactor:dpr});
  const erros = [];
  p.on("pageerror", e => erros.push(e.message));
  try {
    await p.addInitScript(preparar, caso);
    await p.route("**/*", rota => {
      const { origin, pathname } = new URL(rota.request().url());
      if (origin !== "http://127.0.0.1" || !/^\/[\w./-]+$/.test(pathname)) return rota.abort();
      try {
        return rota.fulfill({ contentType: tipos[pathname.split(".").at(-1)], body: carregar(ref, pathname.slice(1)) });
      } catch { return rota.fulfill({status:404, body:""}); }
    });
    await p.goto("http://127.0.0.1/index.html");
    const def = pista === "tudo-caro" ? JSON.parse(readFileSync(join(t,"bancada295/bancada/pistas-estresse/tudo-caro.json"))) : null;
    await p.evaluate(async ({pista,pontos,def,caso}) => {
      const {blocoNovo,PISTAS_OFICIAIS} = await import("./blocos.js");
      const b=blocoNovo("comeco_reto",1), r=blocoNovo("reta",2,400), f=blocoNovo("final",3,3400);
      r.params.comprimento=3000;
      r.params.corredor=f.params.corredor=800;
      window.pista = {...(def ?? PISTAS_OFICIAIS[pista] ?? {blocos:[b,r,f],jogo:"2.95",tema:"classico",nome:"A17"}), checkpoints:pontos};
      el("teste-barra").getBoundingClientRect = () => ({bottom:50});
      if (caso === "wasm") { editar(window.pista); quadro(); soltar(); }
      else if (iniciar(window.pista, () => {}) !== null) throw Error("Pista recusada");
    }, {pista,pontos,def,caso});
    const esperar = fn => p.waitForFunction(fn, null, {polling:30,timeout:45000});
    const ler = () => p.evaluate(() => situacao());
    const antes = await ler();
    const cenas = [];
    if (caso === "wasm") {
      for (let i=0;i<3;i++) {
        await p.evaluate(() => { el("ed-testar").click(); quadro(); });
        if (ref === "b340a53") await esperar(() => testeDoEditor.erro);
        cenas.push(await p.evaluate(() => {
          const msg = el("ed-recados").lastElementChild;
          const estado = {...situacao(), recado: msg?.checkVisibility() ? msg.innerText : null};
          if (!el("teste-externo").hidden) el("teste-voltar").click();
          quadro();
          return {...estado, porQuadro:quadro()};
        }));
      }
    } else if (caso === "canvas") {
      for (let i=0;i<2;i++) {
        if (i) await p.evaluate(() => iniciar(pista, () => {}));
        await p.evaluate(() => { quadro(); soltar(); });
        const imediato = await ler();
        if (ref === "b340a53") await esperar(() => !!testeDoEditor.sim);
        cenas.push({imediato,...await p.evaluate(() => { quadro(); return situacao(); })});
        await p.evaluate(() => { el("teste-voltar").click(); quadro(); });
      }
    } else {
      const carga = await p.evaluate(caso => {
        if (caso === "contexto") window.perdido = true;
        quadro();
        if (caso === "reinicio") el("teste-recomecar").click();
        const estado = situacao();
        window.perdido = false;
        soltar();
        return estado;
      }, caso);
      await esperar(() => !!testeDoEditor.sim);
      const capturar = () => p.evaluate(async () => {
        const callbacks = quadro();
        const c = el("teste-tela");
        const rgba = c.getContext("2d").getImageData(0,0,c.width,c.height).data;
        const hash = await crypto.subtle.digest("SHA-256",rgba);
        return {...situacao(), callbacks, camera:pinturas.at(-1), bolinhas:testeDoEditor.sim.bolinhas.length,
          rgba:[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,"0")).join("")};
      });
      const primeira = await capturar();
      cenas.push({carga, ...primeira});
      if (caso !== "contexto") {
        await p.evaluate(() => {
          el("teste-tela").dispatchEvent(new WheelEvent("wheel",{deltaY:-1, clientX:430,clientY:310}));
          el("teste-recomecar").click();
        });
        cenas.push(await capturar());
        await p.evaluate(() => document.querySelector('[data-modo="3d"]').click());
        cenas.push(await capturar());
        assert.equal(await p.evaluate(() => testeDoEditor.modo), "3d");
      }
    }
    console.log(JSON.stringify({ref,caso,pista,pontos,dpr,antes,cenas,erros}));
    assert.deepEqual(erros,[]);
    return cenas;
  } finally {
    await p.context().close();
  }
}
const browser = await chromium.launch({executablePath:process.env.R5_LAUNCHER,headless:false,
  args:["--ozone-platform=x11","--enable-gpu","--use-gl=angle","--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE","--disable-vulkan-surface"]});
try {
  const {gpu} = await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
  assert.match(gpu.auxAttributes.glRenderer,/ANGLE \(NVIDIA, Vulkan/);
  console.log(JSON.stringify({renderer:gpu.auxAttributes.glRenderer,canvas:gpu.featureStatus["2d_canvas"]}));
  const imagens = cenas => cenas.map(({rgba,camera,bolinhas,callbacks,erro}) => ({rgba,camera,bolinhas,callbacks,erro}));
  for (const caso of ["reinicio","contexto","wasm","canvas"]) {
    const resultados = [];
    if (caso === "reinicio") {
      const a = await cena(browser,"b340a53",caso);
      const aa = await cena(browser,"b340a53",caso);
      assert.deepEqual(imagens(a),imagens(aa));
    }
    for (const ref of versoes.slice(0,caso==="reinicio"?5:3)) resultados.push(await cena(browser,ref,caso));
    const [base,antes,depois,v29,pr29] = resultados;
    if (caso === "reinicio") {
      assert.deepEqual(imagens(base),imagens(depois));
      assert.deepEqual(resultados.map(c=>c[0].mundos),[2,1,1,2,1]);
      assert.deepEqual(resultados.map(c=>c[0].camera.x.toFixed(1)),["2849.6","1359.0","2849.6","2849.6","1359.0"]);
      assert.equal(depois[0].bolinhas,30);
      assert.equal(depois[0].camera.zoom.toFixed(3), "0.548");
      assert.equal(antes[0].camera.zoom.toFixed(3), "0.256");
      assert.notEqual(depois[0].camera.zoom,depois[1].camera.zoom);
    } else if (caso === "contexto") {
      assert.equal(antes[0].desenhos,0);
      assert.deepEqual(imagens(base),imagens(depois));
      assert.equal(depois[0].desenhos,1);
    } else if (caso === "wasm") {
      assert.deepEqual(antes.map(c=>c.porQuadro),[2,3,4]);
      for (const v of [base,depois]) assert.deepEqual(v.map(c=>c.porQuadro),[1,1,1]);
      assert(depois.every(c=>c.recado.includes("sem WebAssembly")));
    } else {
      assert.equal(antes[1].aviso,null);
      assert(depois.every(c=>c.aviso && c.erro && c.mundos===0));
    }
  }
  for (const [pista,pontos] of Object.entries(bandeiras)) for (const ponto of pontos) {
    const a = await cena(browser,"b340a53","reinicio",pista,[ponto],2);
    const aa = await cena(browser,"b340a53","reinicio",pista,[ponto],2);
    const b = await cena(browser,"dda352a","reinicio",pista,[ponto],2);
    assert.deepEqual(imagens(a),imagens(aa));
    assert.deepEqual(imagens(a),imagens(b));
    assert.equal(b[0].bolinhas,30);
  }
} finally { await browser.close(); }
