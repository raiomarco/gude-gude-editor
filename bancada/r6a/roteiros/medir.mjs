import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { loadavg } from "node:os";
import { resolve } from "node:path";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { Worker as Thread } from "node:worker_threads";

const [repo, raiz, modo] = process.argv.slice(2);
const { montarPistaDaBancada, definicaoDaPista, SEMENTE } = await import(pathToFileURL(resolve(repo, "bancada/pista.mjs")));
const url = (lado, arq) => pathToFileURL(resolve(raiz, lado, arq)).href;
const relogio = Symbol.for("R6a.montarCelulas");
const estados = new Map();
const instante = () => performance.now();
const medir = fn => { const t = instante(), valor = fn(); return [valor, instante() - t]; };
const media = (n, d) => n / d;
const hash = dado => createHash("sha256").update(JSON.stringify(dado)).digest("hex");
const gravar = (teste, par, dados) => console.log(JSON.stringify({ teste, par, carga: loadavg()[0], dados }));
const bases = ["A", "A2"];
const checkpoint = [ -14048.26, 41772.298 ];
const opcoes = (quantas, lugares = null) => ({ quantas, lugares, semente: SEMENTE });

const registrar = registerHooks({
  load(endereco, contexto, original) {
    const retorno = original(endereco, contexto);
    if (!endereco.startsWith(pathToFileURL(raiz).href + "/")) return retorno;
    if (endereco.endsWith("/editor.js")) {
      return { ...retorno, source: retorno.source.toString() + "\nexport { choquesDosCanhoes };\n" };
    }
    if (endereco.endsWith("/externo.js")) {
      return { ...retorno, source: retorno.source.toString().replace(/^abrirEditor\(\{ externo: true,.*$/m, "") +
        "\nexport { teste, sairDoTeste, camadasDoTeste };\n" };
    }
    if (modo !== "checkpoint" || !endereco.endsWith("/fisica.js")) return retorno;
    const alvo = "function montarCelulas(sim) {", fonte = retorno.source.toString();
    assert(fonte.includes(alvo));
    return { ...retorno, source: fonte.replace(alvo, alvo + `
  const t = performance.now(), c = montarCelulasR6a(sim);
  globalThis[Symbol.for("R6a.montarCelulas")] += performance.now() - t;
  return c;
}
function montarCelulasR6a(sim) {`) };
  },
});

async function abrir(lado, js = []) {
  if (estados.has(lado)) return estados.get(lado);
  const imp = arq => import(url(lado, arq));
  const dados = { F: await imp("fisica.js"), B: await imp("blocos.js") };
  for (const arq of js) dados[arq] = await imp(arq + ".js");
  if (["checkpoint", "passo", "portais", "worker"].includes(modo)) {
    dados.R = (await imp("rapier2d-compat-0.14.0.es.js")).default;
    await dados.R.init();
  }
  estados.set(lado, dados);
  return dados;
}

async function checkpointF95() {
  const lados = [...bases, "v29", "grade-fina", "preparar-pista", "checkpoint-grades", "otimizada"];
  for (const lado of lados) {
    const d = await abrir(lado);
    d.pista = montarPistaDaBancada(d.B, "cima4");
  }
  const criar = (lado) => {
    const { F, R, pista } = estados.get(lado);
    globalThis[relogio] = 0;
    let sim, lugares_ms;
    const inicio = instante();
    if (lado === "checkpoint-grades") {
      sim = F.criarMundo(R, pista);
      const [lugares, ms] = medir(() => F.lugaresNoCheckpoint(pista, checkpoint, 30, sim));
      lugares_ms = ms;
      F.colocarBolinhas(sim, opcoes(30, lugares));
    } else {
      const grades = F.prepararPista?.(pista);
      const [lugares, ms] = medir(() => F.lugaresNoCheckpoint(pista, checkpoint, 30, grades));
      lugares_ms = ms;
      sim = (F.criarSimulacaoDoTeste ?? F.criarSimulacao)(R, pista, opcoes(30, lugares));
    }
    const total_ms = instante() - inicio, grade_ms = globalThis[relogio];
    assert.equal(sim.faltaram, 0);
    const c = sim.celulas;
    const dados = { total_ms, grade_ms, lugares_ms, celulas: c.nx * c.ny, armazenadas: c.valores?.length ?? c.zona.length,
      bytes: c.valores?.byteLength ?? c.zona.byteLength + c.piso.byteLength,
      prova: hash(sim.bolinhas.map(b => [b.x, b.y, b.corpo.translation()])) };
    F.liberar(sim);
    return dados;
  };
  for (let par = 0; par < 4; par++) {
    const ordem = par % 2 ? lados : [...lados].reverse();
    const dados = {};
    for (const lado of ordem) dados[lado] = criar(lado);
    assert.equal(dados.A.prova, dados.A2.prova);
    gravar("checkpoint", par, dados);
  }
}

function simular(d, pista, quantas, lugares) {
  const sim = d.F.criarSimulacao(d.R, pista, opcoes(quantas, lugares));
  assert.equal(sim.faltaram, 0);
  sim.anotarPortais = true;
  d.F.largar(sim);
  return sim;
}

async function passo() {
  const lados = [...bases, "leituras-rapier", "f86-ponte-v29", "f87-bundle", "f88-fisica-leituras-v29", "otimizada"];
  for (const pista of ["cima4", "tudo-caro"]) {
    for (const lado of lados) {
      const d = await abrir(lado);
      d.sim = simular(d, montarPistaDaBancada(d.B, pista), 1000);
    }
    for (let par = 0; par < 6; par++) {
      const dados = {};
      for (const lado of par % 2 ? lados : [...lados].reverse()) {
        const { F, sim } = estados.get(lado);
        const passos = 100;
        const [, duracao] = medir(() => { for (let i = 0; i < passos; i++) F.passo(sim); });
        dados[lado] = { ms: media(duracao, passos), prova: F.assinatura(sim), vivos: sim.bolinhas.filter(b => b.viva).length };
      }
      assert.deepEqual([dados.A.prova, dados.A.vivos], [dados.A2.prova, dados.A2.vivos]);
      gravar("passo-" + pista, par, dados);
    }
    for (const { F, sim } of estados.values()) F.liberar(sim);
  }
}

async function portais() {
  const lados = [...bases, "portais"];
  for (const lado of lados) await abrir(lado);
  for (const extras of [0, 32]) {
    for (const d of estados.values()) {
      const def = definicaoDaPista(d.B, "portal-e-encontro");
      def.jogo = "2.95";
      for (let i = 0; i < extras; i++) {
        const x = 4000 + (i % 8) * 850, y = 4000 + Math.floor(i / 8) * 850, canal = 100 + i;
        const entrada = d.B.blocoNovo("portal", 100 + 2 * i, x, y, 0);
        const saida = d.B.blocoNovo("portal_saida", 101 + 2 * i, x + 300, y, 0);
        Object.assign(entrada.params, { numero: canal, canal });
        saida.params.canal = canal;
        def.blocos.push(entrada, saida);
      }
      const a = d.B.montarPista(def);
      assert(a.ok);
      d.pista = a.pista;
    }
    for (let par = 0; par < 5; par++) {
      const dados = {};
      for (const lado of par % 2 ? lados : [...lados].reverse()) {
        const d = estados.get(lado), sim = simular(d, d.pista, 200);
        const [, ms] = medir(() => { for (let i = 0; i < 1500; i++) d.F.passo(sim); });
        assert(sim.portadas.length > 0);
        dados[lado] = { ms, prova: hash([d.F.assinatura(sim), sim.portadas]) };
        d.F.liberar(sim);
      }
      assert.equal(dados.A.prova, dados.A2.prova);
      gravar("portais-" + (extras + 1), par, dados);
    }
  }
}

async function codificar() {
  const lados = [...bases, "codificar"];
  for (const lado of lados) await abrir(lado, ["codigo"]);
  const B = estados.get("A").B;
  const def = { nome: "Bancada", tema: "classico", jogo: "2.95",
    blocos: Array.from({ length: 200 }, (_, i) => B.blocoNovo(i === 0 ? "comeco" : i === 199 ? "final" : "reta",
      i + 1, (i % 20) * 1400 - 14000, Math.floor(i / 20) * 1400, 0)) };
  for (let par = 0; par < 5; par++) {
    const dados = {};
    for (const lado of par % 2 ? lados : [...lados].reverse()) {
      const C = estados.get(lado).codigo, [codigo, ms] = medir(() => C.codificar(def, "Bancada"));
      dados[lado] = { ms, prova: hash(codigo), bytes: codigo.length };
    }
    assert.equal(dados.A.prova, dados.A2.prova);
    gravar("codificar", par, dados);
  }
}

async function dom() {
  const { createCanvas, Path2D, Image, DOMMatrix } = await import(process.env.R6A_CANVAS ?? "@napi-rs/canvas");
  const noop = () => {};
  const caixas = new Map();
  const canvas = () => createCanvas(300, 150);
  function elemento(tag) {
    const e = tag === "canvas" ? canvas() : {};
    return Object.assign(e, { value: "", textContent: "", style: { setProperty: noop }, dataset: {},
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      append: noop, after: noop, replaceChildren: noop, addEventListener: noop, setAttribute: noop, querySelector: () => elemento("div"),
      getBoundingClientRect: () => ({ bottom: 50, width: 640, height: 480 }), hidden: true });
  }
  const getElementById = id => {
    if (!caixas.has(id)) caixas.set(id, elemento(id.endsWith("-tela") ? "canvas" : "div"));
    return caixas.get(id);
  };
  Object.assign(globalThis, { Path2D, Image, DOMMatrix, window: globalThis, EDITOR_EXTERNO: true,
    addEventListener: noop, ResizeObserver: class { observe() {} }, innerWidth: 640, innerHeight: 480, requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    history: { replaceState: noop, pushState: noop }, location: { search: "" },
    document: { createElement: elemento, documentElement: elemento("div"), getElementById,
      querySelectorAll: () => [], querySelector: getElementById, addEventListener: noop } });
  return { createCanvas };
}

async function avisos() {
  await dom();
  const lados = [...bases, "avisos-indice-2"];
  for (const lado of lados) await abrir(lado, ["editor"]);
  for (const pista of ["canhoes-16", "canhoes-198"]) {
    for (const d of estados.values()) d.pista = montarPistaDaBancada(d.B, pista);
    for (let par = 0; par < 6; par++) {
      const dados = {};
      for (const lado of par % 2 ? lados : [...lados].reverse()) {
        const { editor, pista } = estados.get(lado);
        const [avisos, ms] = medir(() => editor.choquesDosCanhoes(pista));
        assert(avisos.length);
        dados[lado] = { ms, prova: hash(avisos), avisos: avisos.length, pisos: pista.pisos.length };
      }
      assert.equal(dados.A.prova, dados.A2.prova);
      gravar(pista, par, dados);
    }
  }
}

async function desenho() {
  const { createCanvas } = await dom();
  const lados = [...bases, "desenho-cache", "otimizada"];
  for (const lado of lados) {
    const d = await abrir(lado, ["desenho"]);
    d.pista = montarPistaDaBancada(d.B, "cima4");
    d.tela = createCanvas(640, 360);
    assert(d.pista.paredes.length >= 1000);
  }
  for (let par = 0; par < 6; par++) {
    const dados = {};
    for (const lado of par % 2 ? lados : [...lados].reverse()) {
      const { desenho: D, pista, tela } = estados.get(lado), g = tela.getContext("2d");
      const [, ms] = medir(() => {
        for (let i = 0; i < 5; i++) {
          g.clearRect(0, 0, 640, 360);
          D.desenharPistaPequena(g, pista, 640, 360, 10, pista);
        }
        g.getImageData(0, 0, 1, 1);
      });
      const prova = createHash("sha256").update(g.getImageData(0, 0, 640, 360).data).digest("hex");
      dados[lado] = { ms: ms / 5, prova };
    }
    assert.equal(dados.A.prova, dados.A2.prova);
    gravar("miniatura-cima4", par, dados);
  }
}

async function ciclo() {
  const { createCanvas } = await dom();
  const lados = [...bases, "testar-ciclo-2"];
  for (const lado of lados) await abrir(lado, ["desenho", "externo"]);
  const prova = ({ teste }, tela, sombra, turbo) => ({
    estado: [Boolean(teste.pista), Boolean(teste.def), Boolean(teste.desenho), teste.rodando],
    pixels: [tela, sombra, turbo].map(c => c.width * c.height),
  });
  for (let par = 0; par < 6; par++) {
    const dados = {};
    for (const lado of par % 2 ? lados : [...lados].reverse()) {
      const { externo: E } = estados.get(lado), { teste } = E;
      const tela = document.getElementById("teste-tela");
      const antes = [];
      let depois;
      const [, ms] = medir(() => {
        for (let i = 0; i < 20; i++) {
          tela.width = 640; tela.height = 480;
          const sombra = createCanvas(640, 480), turbo = createCanvas(320, 160);
          teste.pista = {}; teste.def = {}; teste.rodando = true;
          teste.desenho = { sombraDaPlataforma: { canvas: sombra }, turbosGuardados: new Map([[1, { fases: [turbo] }]]) };
          if (i === 0) antes.push(...prova(E, tela, sombra, turbo).pixels);
          E.sairDoTeste();
          depois = prova(E, tela, sombra, turbo);
        }
      });
      dados[lado] = { ms: ms / 20, antes, depois };
    }
    assert.deepEqual(dados.A.depois, dados.A2.depois);
    gravar("ciclo-sair", par, dados);
  }
}

async function worker() {
  const dA = await abrir("A"), dA2 = await abrir("A2"), dB = await abrir("worker-testar-a4", ["teste-no-worker"]);
  const threads = [];
  globalThis.Worker = class {
    constructor(endereco) {
      const fonte = `import { parentPort, workerData } from "node:worker_threads";
      globalThis.self = globalThis; globalThis.postMessage = (m, buffers) => parentPort.postMessage(m, buffers);
      await import(workerData); parentPort.on("message", data => self.onmessage({ data }));`;
      this.thread = new Thread(new URL("data:text/javascript," + encodeURIComponent(fonte)), { workerData: endereco.href });
      threads.push(this.thread);
    }
    addEventListener(nome, cb) {
      this.thread.on(nome, mensagem => cb(nome === "message" ? { data: mensagem } : mensagem));
    }
    postMessage(m) { this.thread.postMessage(m); }
    terminate() { return this.thread.terminate(); }
  };
  const config = opcoes(1000);
  const a = simular(dA, montarPistaDaBancada(dA.B, "cima4"), 1000);
  const a2 = simular(dA2, montarPistaDaBancada(dA2.B, "cima4"), 1000);
  let falha;
  const motor = dB["teste-no-worker"].abrirMotorDoTeste(montarPistaDaBancada(dB.B, "cima4"), config, () => { falha = true; });
  const prova = sim => hash(sim.bolinhas.map(({ id, x, y, g, ax, ay, ag, viva }) => [id, x, y, g, ax, ay, ag, viva]));
  try {
    await motor.pronto;
    assert(await motor.largar());
    for (let par = 0; par < 6; par++) {
      const dados = {};
      for (const lado of par % 2 ? ["A", "A2", "B"] : ["B", "A2", "A"]) {
        const sim = lado === "A" ? a : lado === "A2" ? a2 : motor.sim;
        const passos = 90, inicio = instante(), cpu = process.threadCpuUsage();
        let execucao_ms = 0, esperas = 0;
        for (let i = 0; i < passos; i++) {
          const t = instante();
          if (lado === "B") {
            motor.adiantar();
            const espera = motor.avancar();
            execucao_ms += instante() - t;
            if (espera) { esperas++; assert.equal(await espera, true); }
          } else {
            (lado === "A" ? dA : dA2).F.passo(sim);
            execucao_ms += instante() - t;
          }
        }
        const uso = process.threadCpuUsage(cpu);
        dados[lado] = { ms: (instante() - inicio) / passos, cpuPrincipal_ms: (uso.user + uso.system) / (1000 * passos),
          chamadas_ms: execucao_ms / passos, esperas, prova: prova(sim) };
      }
      assert.equal(dados.A.prova, dados.A2.prova);
      assert(!falha);
      gravar("worker-cima4", par, dados);
    }
  } finally {
    motor.fechar();
    await Promise.all(threads.map(t => t.terminate()));
    dA.F.liberar(a); dA2.F.liberar(a2);
  }
}

console.log(JSON.stringify({ node: process.version, modo }));
await ({ checkpoint: checkpointF95, passo, portais, codificar, avisos, desenho, ciclo, worker })[modo]();
registrar.deregister();
