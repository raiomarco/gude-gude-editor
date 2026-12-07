import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { medirFluxo, medirDesenho, provarPorta, provarDesenho, provarAbertura, provarParNoEditor, provarEvento, relogio } from "./pagina.mjs";

const [perfil, dprArg, filtro = "", etapa = "pixel"] = process.argv.slice(2);
const dpr = Number(dprArg), rtx = perfil === "rtx";
assert(["rtx", "software"].includes(perfil) && [1, 2].includes(dpr));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const obter = (ref, nome) => execFileSync("git", ["show", ref + ":" + nome], { maxBuffer: 8 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
const f60 = obter("2e87137", "bancada/editor-otimizado/pagina.mjs").toString()
  .replace("ctx.getImageData(0, 0, el.width, el.height).data", "window.r5Pixels(el)");
const f52 = await import("data:text/javascript;base64," + obter("57958d7", "bancada/worker-rtx/pagina.mjs").toString("base64"));
const orig = execFileSync("git", ["rev-parse", "a174470"], { encoding: "utf8" }).trim();
const grupos = [
  { cena: "portas", nomes: ["portais", "leituras-rapier", "grade-fina", "preparar-pista", "funis-js", "diagnostico-testar", "reuso-editor", "desenho-cache", "worker-testar"], modo: "3d" },
  { cena: "portas", nomes: ["diagnostico-testar", "reuso-editor", "worker-testar"], modo: "simples" },
  { cena: "evento", nomes: ["portais"], pista: "portal-e-encontro" },
  { cena: "evento", nomes: ["funis-js"], pista: "funil-com-pinos" },
  { cena: "desenho", nomes: ["desenho-cache"] },
  { cena: "editor", nomes: ["codificar", "montagem-editor", "reuso-editor"], gesto: "gerar", custo: 2 },
  { cena: "editor", nomes: ["codificar", "reuso-editor"], gesto: "colar", custo: 2 },
  ...[2, 9].map(custo => ({ cena: "editor", nomes: ["ima-editor", "montagem-editor", "reuso-editor", "editor-setas"], gesto: "peca", custo })),
  { cena: "editor", nomes: ["editor-conexoes-visiveis", "editor-setas"], gesto: "camera", custo: 2 },
  { cena: "editor", nomes: ["editor-conexoes-visiveis", "editor-setas"], gesto: "zoom", custo: 2 },
  { cena: "editor", nomes: ["indice-selecao-editor"], gesto: "selecionar", custo: 2 },
  { cena: "par-no-editor", nomes: ["montagem-editor", "reuso-editor", "editor-setas", "indice-selecao-editor"], custo: 2 },
  { cena: "abertura", nomes: ["diagnostico-testar", "worker-testar"], pista: "cima4" },
  { cena: "f52", nomes: ["diagnostico-testar", "worker-testar"], pista: "cima1", n: 200, modo: "simples", queda: true },
  { cena: "f52", nomes: ["diagnostico-testar", "worker-testar"], pista: "cima4", n: 1000, modo: "3d", queda: true },
];
const versoes = new Map([["base", orig]]);
for (const nome of new Set(grupos.flatMap(g => g.nomes))) {
  versoes.set(nome, execFileSync("git", ["rev-parse", "v29/" + nome], { encoding: "utf8" }).trim());
}
const porta = readFileSync(new URL("../pistas-teste/botao-e-porta.json", import.meta.url));
const pistasDeEvento = new Map(["portal-e-encontro", "funil-com-pinos"].map(id => [
  "r5-" + id + ".json", readFileSync(new URL("../pistas-teste/" + id + ".json", import.meta.url)),
]));

function instrumentar(nome, codigo) {
  if (nome === "editor.js") {
    return codigo.replace("function quadro(agora = performance.now()) {",
      "$&\n  const inicioR5 = window.f42RelogioReal();")
      .replace(/  requestAnimationFrame\(quadro\);\n}\n\n\/\/ O CANHÃO no editor/,
        "  window.f42Quadro?.(agora, inicioR5);\n$&")
      + `\nwindow.f42Ed = { abrirDefinicao, paraTela, paraMundo, areaLivre, blocoEm, numerosNaTela, arraste: () => arraste,
        reiniciar: () => { arraste = null; zoomSuave = null; pairando = null; mouseNaTela = null;
          ultimoDesenho = { chave: "", quando: 0, analise: null, checkpoints: null }; } };`;
  }
  if (nome === "blocos.js") {
    const alvo = "pista.msDosEncontros = encontros ? performance.now() - t0 : 0;";
    assert(codigo.includes(alvo), "Relógio dos encontros mudou");
    return codigo.replace(alvo, "pista.msDosEncontros = encontros ? (window.r5Custo ?? performance.now() - t0) : 0;")
      .replace(/^(export function montarPista\(.*?\) \{)$/m, "$1\n  if (window.r5Montagens !== undefined) window.r5Montagens++;");
  }
  if (nome === "externo.js") {
    return codigo.replace(/^( +)\$\("teste-tempo"\)\.textContent = .+;$/m,
      "$&\n$1window.f46.quadro?.(agora, sim, fracao);")
      .replace(/^( +)desenharQuadro\(teste\.desenho, ctx,.+;$/m,
        "$1teste.desenho.queda = window.f46.queda?.(sim) || null;\n$&")
      .replace(/(const espera = motor\.avancar\(\);)/, "$1\n          if (espera) window.f46.esperas++;")
      + "\nwindow.f46 = { aoTestar, desenharQuadroDoTeste };";
  }
  if (etapa === "pixel" && nome === "teste-worker.js") {
    return codigo.replace("numeros, extras, eventos, pedacos,", `$& prova: assinatura(sim),
      portasNaFisica: sim.portas.map(p => [p.corpo.translation().x, p.corpo.translation().y, p.corpo.isEnabled()]),`)
      .replace("const recuou = sim.passos > m.passo;", "$&\n      if (recuou) postMessage({ acao: 'r5recuo', rodada: pedido.rodada });");
  }
  if (etapa === "pixel" && nome === "teste-no-worker.js") {
    return codigo.replace("function aplicarRetrato(sim, m) {", "$&\n  sim.prova = m.prova;\n  sim.portasNaFisica = m.portasNaFisica;")
      .replace('if (m.acao === "falhou")', 'if (m.acao === "r5recuo") { window.f46.recuos++; return; }\n    $&');
  }
  return codigo;
}
const cache = new Map();
const tipos = { js: "text/javascript", mjs: "text/javascript", html: "text/html", json: "application/json", svg: "image/svg+xml", woff2: "font/woff2" };
const servidor = createServer((req, res) => {
  try {
    const [, id, ...partes] = new URL(req.url, "http://localhost").pathname.split("/");
    const nome = partes.join("/");
    assert(versoes.has(id) && /^[\w./-]+$/.test(nome) && !partes.includes(".."));
    const chave = id + "/" + nome;
    if (!cache.has(chave)) {
      const dado = nome === "r5-editor.mjs" ? f60 : nome === "r5-porta.json" ? porta :
        pistasDeEvento.get(nome) ?? obter(versoes.get(id), nome);
      cache.set(chave, nome.endsWith(".js") ? instrumentar(nome, dado.toString()) : dado);
    }
    res.setHeader("Content-Type", tipos[nome.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(chave));
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + servidor.address().port;
const escopo = process.env.R5_SCOPE;
let browser;
const anotar = r => console.log(JSON.stringify({ perfil, dpr, ...r }));
async function tomar(id, caso, worker = false) {
  const { cena, gesto, custo } = caso;
  const pagina = await browser.newPage({
    viewport: cena === "f52" ? { width: 1280, height: 720 } : { width: 960, height: 640 },
    deviceScaleFactor: dpr,
  });
  const erros = [];
  pagina.on("pageerror", e => erros.push(e.message));
  let liberarCarga;
  const esperaDeCarga = new Promise(ok => { liberarCarga = ok; });
  try {
    await pagina.context().route("**/*", async rota => {
      const endereco = rota.request().url();
      if (!endereco.startsWith(url + "/")) return rota.abort();
      if (cena === "abertura" && endereco.includes("/rapier2d-compat-")) {
        await esperaDeCarga;
      } else if (gesto === "corrida-de-carga" && endereco.includes("/rapier2d-compat-")) {
        await new Promise(resolve => setTimeout(resolve, 260));
      }
      return rota.continue();
    });
    if (cena === "f52") await pagina.addInitScript(f52.instalarRelogio, true);
    await pagina.addInitScript(relogio, { custo, instalarRAF: cena !== "f52" && cena !== "tempo-worker" });
    await pagina.goto(url + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));
    await pagina.evaluate(async () => {
      await document.fonts.ready;
      Object.assign(window.f46, { B: await import("./blocos.js"), F: await import("./fisica.js") });
    });
    let resultado;
    if (cena === "tempo-editor") {
      return await pagina.evaluate(async gesto => {
        const { executar } = await import("./r5-editor.mjs");
        await executar({ n: 200, gesto, fita: true, setas: true, mistura: gesto === "peca" });
        const n = await window.f42Fita.reiniciar(), amostras = [];
        for (let i = 0; i < n; i++) {
          const r = window.f42Fita.passo(i);
          if (r.desenho !== null) amostras.push(r.evento + r.desenho + r.flush);
        }
        if (!amostras.length) throw Error("Sem quadros para medir");
        return { amostras };
      }, gesto);
    } else if (cena === "tempo-fluxo") {
      return await pagina.evaluate(medirFluxo, gesto);
    } else if (cena === "tempo-desenho") {
      return await pagina.evaluate(medirDesenho);
    } else if (cena === "tempo-worker") {
      const cdp = await pagina.context().newCDPSession(pagina);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await pagina.evaluate(async worker => {
        const $ = id => document.getElementById(id), teste = window.testeDoEditor;
        $("editor").hidden = true;
        $("teste-quantas").value = 1000;
        const erro = window.f46.aoTestar(window.f46.B.PISTAS_OFICIAIS.cima4, () => {});
        if (erro) throw Error(erro);
        const limite = Date.now() + 45000;
        while (!teste.sim && Date.now() < limite) await new Promise(resolve => setTimeout(resolve, 20));
        if (!teste.sim || Boolean(teste.motor) !== worker) throw Error("O Testar não abriu com o motor esperado");
      }, worker);
      return await pagina.evaluate(f52.medir, 2500);
    } else if (cena === "abertura") {
      resultado = await pagina.evaluate(provarAbertura);
    } else if (cena === "f52") {
      const fita = await pagina.evaluate(f52.provar, { ...caso, dpr, worker, intervaloReal: rtx ? 200 : 0 });
      if (worker && caso.queda) assert(fita.recuos > 0, "Corte não recuou a previsão do Worker");
      resultado = fita.quadros;
    } else if (cena === "portas") {
      resultado = await pagina.evaluate(provarPorta, { ...caso, worker, intervalo: rtx ? 35 : 0 });
    } else if (cena === "evento") {
      resultado = await pagina.evaluate(provarEvento, { ...caso, dpr, intervalo: rtx ? 35 : 0 });
    } else if (cena === "desenho") {
      resultado = await pagina.evaluate(provarDesenho, { dpr, intervalo: rtx ? 35 : 0 });
    } else if (cena === "par-no-editor") {
      resultado = await pagina.evaluate(provarParNoEditor);
    } else {
      resultado = await pagina.evaluate(async gesto => {
        const { executar } = await import("./r5-editor.mjs");
        await executar({ n: 200, gesto, prova: true, voltas: 1, setas: true, mistura: !["gerar", "colar"].includes(gesto) });
        return (await window.f42Rodar()).estados;
      }, gesto);
    }
    assert(resultado.length > 0);
    assert.deepEqual(erros, []);
    return resultado;
  } finally {
    liberarCarga();
    await pagina.close();
  }
}
const imagem = quadro => quadro.rgba ?? quadro.hash;
const estado = ({ rgba, hash, ...quadro }) => JSON.stringify(quadro);
try {
  const args = rtx
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
    : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  browser = await chromium.launch({ executablePath: fileURLToPath(new URL("navegador.sh", import.meta.url)),
    headless: false, args: ["--ozone-platform=x11", "--window-size=1366,800", ...args] });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const { "2d_canvas": canvas, rasterization: raster } = gpu.featureStatus;
  const renderer = gpu.auxAttributes.glRenderer;
  assert.equal(canvas, rtx ? "enabled" : "disabled_software");
  assert.equal(raster, rtx ? "enabled" : "disabled_software");
  assert.match(renderer, rtx ? /NVIDIA/i : /SwiftShader/i);
  const limite = execFileSync("systemctl", ["--user", "show", escopo + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(limite, "4294967296");
  const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
  const processos = processInfo.filter(p => ["browser", "gpu"].includes(p.type.toLowerCase()));
  assert(processos.some(p => p.type.toLowerCase() === "browser"));
  for (const { id } of processos) {
    assert(readFileSync(`/proc/${id}/cgroup`, "utf8").includes("/" + escopo + ".scope"));
    assert.match(readFileSync(`/proc/${id}/status`, "utf8"), /^Cpus_allowed_list:\s+4-11$/m);
  }
  anotar({ tipo: "perfil", base: orig, canvas, raster, renderer, limite, cpus: "4-11", chromium: browser.version() });
  if (etapa === "tempo") {
    const ensaios = [
      ["ima-editor", "tempo-editor", "peca"],
      ["editor-setas", "tempo-editor", "peca"],
      ["editor-conexoes-visiveis", "tempo-editor", "camera"],
      ["indice-selecao-editor", "tempo-editor", "selecionar"],
      ["reuso-editor", "tempo-fluxo", "montagens"],
      ["diagnostico-testar", "tempo-fluxo", "corrida-de-carga"],
      ["desenho-cache", "tempo-desenho"],
      ["worker-testar", "tempo-worker"],
    ];
    for (const [nome, cena, gesto] of ensaios) {
      if (!new RegExp(filtro).test(nome)) continue;
      for (let par = 1; par <= 3; par++) {
        const caso = { cena, gesto, custo: 2 };
        const ordem = par === 2 ? ["B", "A2", "A"] : ["A", "A2", "B"];
        const resultados = {};
        try {
          for (const lado of ordem) resultados[lado] = await tomar(lado === "B" ? nome : "base", caso, lado === "B" && nome === "worker-testar");
          anotar({ tipo: "tempo", nome, par, resultados, carga: loadavg() });
        } catch (e) {
          anotar({ tipo: "erro-tempo", nome, par, erro: e.stack });
        }
      }
    }
  }
  for (const { nomes, ...caso } of etapa === "tempo" ? [] : grupos) {
    const campo = [caso.cena, caso.gesto, caso.custo, caso.pista, caso.modo].filter(Boolean).join("/");
    const candidatas = nomes.filter(n => new RegExp(filtro).test(campo + " " + n));
    if (!candidatas.length) continue;
    try {
      const a = await tomar("base", caso), aa = await tomar("base", caso);
      assert.equal(a.length, aa.length);
      assert.deepEqual(a.map(estado), aa.map(estado), "A/A divergiu no estado");
      const instaveis = a.flatMap((q, i) => imagem(q) === imagem(aa[i]) ? [] : [i]);
      const controles = [a, aa];
      const elegivel = ["f52", "abertura"].includes(caso.cena) && caso.pista === "cima4" && rtx
        && instaveis.every(i => i === 0);
      if (elegivel) {
        for (let i = 0; i < 3; i++) controles.push(await tomar("base", caso));
      }
      const controle = controles.every(tomada => tomada.length === a.length && tomada.every((q, i) =>
        estado(q) === estado(a[i]) && (imagem(q) === imagem(a[i]) || (elegivel && i === 0))));
      for (const nome of candidatas) {
        for (const worker of nome === "worker-testar" ? [true, false] : [false]) {
          try {
            const b = await tomar(nome, caso, worker);
            assert.equal(b.length, a.length);
            const rgba = b.flatMap((q, i) => controles.some(r => imagem(r[i]) === imagem(q)) ? [] : [i]);
            const estados = b.flatMap((q, i) => estado(a[i]) === estado(q) ? [] : [i]);
            anotar({ tipo: "prova", caso: campo, nome, sha: versoes.get(nome), worker, controle, quadros: b.length,
              instaveis, rgba, estados, controles: controles.map(r => r.map(imagem)), quadrosB: b.map(imagem) });
          } catch (e) {
            anotar({ tipo: "erro", caso: campo, nome, worker, erro: e.stack });
          }
        }
      }
    } catch (e) {
      anotar({ tipo: "erro", caso: campo, nomes: candidatas, erro: e.stack });
    }
  }
} finally {
  await browser?.close();
  servidor.close();
}
