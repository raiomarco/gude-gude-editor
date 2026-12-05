// Exercita falhas do Testar no editor público. Uso: node bancada/diagnostico.mjs ORIGINAL/ OTIMIZADO/
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const urls = process.argv.slice(2);
assert.equal(urls.length, 2);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const janela = process.env.GUDE_JANELA === "1";
const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"];
if (janela) args.push("--ozone-platform=x11", "--window-size=2600,1550");
const navegador = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  headless: !janela, args,
});
const casos = {
  "sem-wasm": () => { delete globalThis.WebAssembly; },
  "sem-filtro": () => { delete CanvasRenderingContext2D.prototype.filter; },
  "sem-structuredClone": () => { delete globalThis.structuredClone; },
  "sem-canvas": () => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) { return this.id === "teste-tela" ? null : get.apply(this, args); };
  },
  "contexto-perdido": () => {
    const perdido = CanvasRenderingContext2D.prototype.isContextLost;
    CanvasRenderingContext2D.prototype.isContextLost = function () {
      return this.canvas.id === "teste-tela" && !!globalThis.perdeuTela || perdido.call(this);
    };
  },
  "sem-3d": () => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args) { return globalThis.falhou3D && !this.id ? null : get.apply(this, args); };
  },
  "falha-no-quadro-3d": () => {
    const desenhar = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (globalThis.falhou3D && this.canvas.id === "teste-tela" && globalThis.testeDoEditor?.modo === "3d") throw new Error("Falha de desenho induzida");
      return desenhar.apply(this, args);
    };
  },
  "falha-rede": null,
  "csp-sem-wasm": null,
  "falha-criacao": null,
  "voltar-durante-carga": null,
  "recomecar-durante-carga": null,
  "repetir-inicializacao": () => {
    const instanciar = WebAssembly.instantiate;
    let primeira = true;
    WebAssembly.instantiate = function (...args) {
      if (primeira) { primeira = false; return Promise.reject(new Error("Falha transitória de Wasm")); }
      return instanciar.apply(this, args);
    };
  },
  "worker-indisponivel": () => {
    globalThis.Worker = class { constructor() { throw new Error("Worker indisponível"); } };
  },
};

async function testar(url, caso, preparar, otimizado) {
  const pagina = await navegador.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const erros = [];
  pagina.setDefaultTimeout(12000);
  let pedidos = 0, liberarCarga;
  const aguardar = new Promise((resolve) => { liberarCarga = resolve; });
  const origem = new URL(url).origin;
  const entrada = new URL(url);
  if (caso === "worker-indisponivel") entrada.searchParams.set("worker", "1");
  try {
    if (preparar) await pagina.addInitScript(preparar);
    pagina.on("pageerror", (e) => erros.push(e.message));
    await pagina.route("**/*", async (rota) => {
      const { origin, pathname } = new URL(rota.request().url());
      if (origin !== origem) return rota.abort();
      if (pathname.includes("rapier2d-compat")) {
        pedidos++;
        if (caso === "falha-rede") return rota.fulfill({ status: 503, body: "Falha induzida" });
        if (caso.endsWith("durante-carga")) await aguardar;
      }
      if (pathname.endsWith("/externo.js")) {
        const resposta = await rota.fetch();
        let fonte = await resposta.text();
        if (caso === "falha-criacao") fonte = fonte.replaceAll("criarSimulacao(RAPIER,", "falharCriacao(RAPIER,") +
          '\nfunction falharCriacao() { throw new Error("Falha de criação induzida"); }';
        return rota.fulfill({ response: resposta, body: fonte + "\nwindow.abrirTesteBancada = aoTestar;\n" });
      }
      if (caso === "csp-sem-wasm" && rota.request().resourceType() === "document") {
        const resposta = await rota.fetch();
        return rota.fulfill({ response: resposta, headers: { ...resposta.headers(), "content-security-policy": "script-src 'self'" } });
      }
      return rota.continue();
    });
    await pagina.goto(entrada.href);
    const imediato = await pagina.evaluate(async () => {
      const { PISTAS_OFICIAIS } = await import("./blocos.js");
      window.voltou = false;
      window.preparos = 0;
      const teste = window.testeDoEditor;
      let sim = teste.sim;
      Object.defineProperty(teste, "sim", { get: () => sim, set: (valor) => { sim = valor; if (valor) window.preparos++; } });
      return window.abrirTesteBancada(PISTAS_OFICIAIS.cima1, () => { window.voltou = true; });
    }).catch((e) => e.message);
    const situacao = pagina.locator("#teste-situacao");
    const pronta = () => pagina.waitForFunction(() => !!testeDoEditor.sim);
    const status = async () => {
      await situacao.waitFor({ state: "visible" });
      return situacao.innerText();
    };
    if (caso === "sem-wasm" && otimizado) {
      assert.match(imediato, /sem WebAssembly/);
      assert.equal(pedidos, 0);
    } else if (caso === "sem-canvas" && !otimizado) {
      await pronta();
      assert.equal(await pagina.evaluate(() => testeDoEditor.erro), true);
      assert.equal(await situacao.isVisible(), false);
    } else if (["sem-wasm", "falha-rede", "csp-sem-wasm", "falha-criacao", "sem-canvas", "repetir-inicializacao"].includes(caso)) {
      await pagina.waitForFunction(() => document.querySelector("#teste-situacao.erro"));
      const texto = await status();
      assert.match(texto, /não conseguiu/);
      if (caso === "repetir-inicializacao") {
        await situacao.getByRole("button", { name: "Recomeçar" }).click();
        await pronta();
        assert.equal(await situacao.isVisible(), false);
      } else {
        await situacao.getByRole("button", { name: "Voltar ao editor" }).click();
        assert.equal(await pagina.evaluate(() => voltou), true);
      }
    } else if (caso.endsWith("durante-carga")) {
      assert.match(await status(), /Carregando a física/);
      if (caso === "voltar-durante-carga") await pagina.locator("#teste-voltar").click();
      else await pagina.evaluate(() => document.querySelector("#teste-recomecar").click());
      const resposta = pagina.waitForResponse((r) => r.url().includes("rapier2d-compat"));
      liberarCarga();
      await resposta;
      if (caso === "voltar-durante-carga") {
        await pagina.waitForFunction(() => document.querySelector("#teste-externo").hidden);
        await pagina.evaluate(async () => { const { default: rapier } = await import("./rapier2d-compat-0.14.0.es.js"); await rapier.init(); });
        assert.equal(await pagina.evaluate(() => preparos), 0);
      } else await pronta();
      assert.equal(await pagina.evaluate(() => preparos), caso === "voltar-durante-carga" ? 0 : otimizado ? 1 : 2);
    } else {
      await pronta();
      if (caso === "contexto-perdido") {
        await pagina.evaluate(() => { globalThis.perdeuTela = true; });
        if (otimizado) assert.match(await status(), /Canvas 2D/);
      } else if (caso === "sem-3d" || caso === "falha-no-quadro-3d") {
        await pagina.evaluate(() => { globalThis.falhou3D = true; document.querySelector('[data-modo="3d"]').click(); });
        if (otimizado) {
          await pagina.waitForFunction(() => testeDoEditor.modo === "simples");
          assert.match(await pagina.locator("#teste-aviso-3d").innerText(), /Continuando em 2D/);
          await pagina.locator("#teste-largar").click();
          await pagina.waitForFunction(() => testeDoEditor.sim.largou);
        } else assert.match(await status(), /desenhar o 3D/);
      } else if (caso === "worker-indisponivel") {
        assert.equal(await pagina.evaluate(() => !!testeDoEditor.motor), false);
      } else {
        await pagina.evaluate(() => document.querySelector('[data-modo="3d"]').click());
        await pagina.waitForFunction(() => testeDoEditor.desenho && !testeDoEditor.erro);
      }
    }
    assert.deepEqual(erros, []);
    console.log(JSON.stringify({ versao: otimizado ? "otimizado" : "original", caso, imediato, pedidos,
      ...await pagina.evaluate(() => ({ preparos, modo: testeDoEditor.modo, erro: !!testeDoEditor.erro, voltou })) }));
  } finally {
    liberarCarga();
    await pagina.close();
  }
}
try {
  for (const [i, url] of urls.entries()) for (const [caso, preparar] of Object.entries(casos)) await testar(url, caso, preparar, i === 1);
} finally {
  await navegador.close();
}
