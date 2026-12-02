// F10 — 60 segundos simulados. Servidor estático em 127.0.0.1 e PLAYWRIGHT opcional.
// Uso: taskset -c 12-13 node bancada/mapa-caindo-chromium.mjs URL PASTA [repetições] [filtro] [passos-por-amostra] [cortes-extras/s]
import { strict as assert } from "node:assert";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { resumir, VERSOES } from "./mapa-caindo.mjs";

const [url, pasta, rep = "5", filtro = ".", cadencia = "30", cota = "0"] = process.argv.slice(2);
const raiz = new URL(url), repeticoes = Number(rep), intervalo = Number(cadencia), incluir = new RegExp(filtro);
const cortesPorSegundo = Number(cota);
assert.equal(raiz.hostname, "127.0.0.1");
assert(Number.isInteger(intervalo) && intervalo >= 1 && intervalo <= 60);
const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : "playwright");
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: [
  "--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--disable-vulkan-surface",
] });

try {
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  for (const k of ["2d_canvas", "gpu_compositing", "rasterization"]) assert.equal(gpu.featureStatus[k], "enabled", k);
  assert(!/swiftshader|llvmpipe|software adapter/i.test(gpu.auxAttributes.glRenderer), gpu.auxAttributes.glRenderer);
  await mkdir(pasta, { recursive: true });
  await writeFile(join(pasta, "gpu.json"), JSON.stringify({ versao: browser.version(), renderer: gpu.auxAttributes.glRenderer, recursos: gpu.featureStatus }, null, 2) + "\n");
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const erros = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  await page.route("**/*", (route) => new URL(route.request().url()).origin === raiz.origin ? route.continue() : route.abort());

  const assinaturas = new Map();
  for (const pista of ["cima4", "cima1", "cima2", "cima3"]) for (const bolinhas of [0, 1000, 200]) for (let repeticao = 1; repeticao <= repeticoes; repeticao++) {
    const vistas = ["simples", "3d"].flatMap((modo) => ["toda", "segue"].flatMap((camera) => [1, 2].map((dpr) => ({ modo, camera, dpr }))))
      .filter(({ modo, camera, dpr }) => incluir.test(`${pista}/${bolinhas}/${modo}/${camera}/${dpr}`));
    if (!vistas.length) continue;
    for (const impl of repeticao % 2 ? VERSOES : [...VERSOES].reverse()) {
      const arquivo = join(pasta, `curvas-${pista}-${bolinhas}-${impl}-${repeticao}.json`);
      if (process.env.RETOMAR === "1") {
        try {
          const dados = JSON.parse(await readFile(arquivo, "utf8"));
          const temTudo = vistas.every(({ modo, camera, dpr }) =>
            dados.filter((r) => r.modo === modo && r.camera === camera && r.dpr === dpr).length === 65);
          if (temTudo) continue;
        } catch (erro) {
          if (erro.code !== "ENOENT") throw erro;
        }
      }
      await page.goto(raiz.href, { waitUntil: "load" });
      const resultado = await page.evaluate(async ({ pista, bolinhas, impl, vistas, intervalo, cortesPorSegundo }) => {
        const F = await import("/fisica.js"), D = await import("/desenho.js");
        const { desenharSimples } = await import("/externo.js");
        const { frenteDoMapa } = await import("/mapa-caindo.js");
        const { lugaresNaFrente } = await import("/bancada/lugares-na-frente.mjs");
        const { montarPista, PISTAS_OFICIAIS } = await import("/blocos.js");
        const RAPIER = (await import("/rapier2d-compat-0.14.0.es.js")).default;
        await RAPIER.init();
        const p = montarPista(PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista;
        const lugares = lugaresNaFrente(p, bolinhas);
        const sim = F.criarSimulacao(RAPIER, p, { quantas: bolinhas, lugares, semente: 123456789, mapaCaindo: { versao: impl } });
        if (sim.faltaram) throw Error("Largada incompleta.");
        sim.bolinhas.forEach((b) => { b.skin = 1 + b.id % 5; });
        document.body.replaceChildren(); document.body.style.cssText = "margin:0;display:grid;grid-template-columns:repeat(4,1fr)";
        const proximoQuadro = () => new Promise(requestAnimationFrame);
        const { x1, y1, x2, y2 } = p.caixa;
        const quadros = vistas.map(({ modo, camera, dpr }) => {
          const canvas = document.createElement("canvas");
          canvas.width = 1280 * dpr; canvas.height = 720 * dpr;
          canvas.style.cssText = `width:${vistas.length === 1 ? 1280 : 320}px;height:auto;display:block`;
          document.body.append(canvas);
          const ctx = canvas.getContext("2d"), cam = camera === "toda"
            ? { x: (x1 + x2) / 2, y: (y1 + y2) / 2, zoom: Math.min(1280 / (x2 - x1 + 200), 720 / (y2 - y1 + 200)) }
            : { x: p.caminho[0][0], y: p.caminho[0][1], zoom: 0.55 };
          const d = modo === "3d" ? D.criarDesenho(p, { ...D.VISUAL_PADRAO, tema: p.tema }) : null;
          function desenhar(agora, frente) {
            if (camera === "segue" && frente) { cam.x = frente.x; cam.y = frente.y; }
            if (d) D.desenharQuadro(d, ctx, cam, canvas.width, canvas.height, dpr, sim, 0.5, agora);
            else desenharSimples(sim, 0.5, dpr, agora, ctx, cam, canvas.width, canvas.height);
          }
          return { modo, camera, dpr, desenhar, tempos: [], cortes: [] };
        });
        F.largar(sim);
        for (const q of quadros) q.desenhar(0, null);
        const passos = [], total = sim.mapaCaindo.total, faltam = [], intervalos = [], amostrar = 5 * 60, vivas = [];
        let anterior = 0, quadroAnterior, cortesMedidos = 0;
        for (let k = 1 - amostrar; k <= total; k++) {
          if ((k - 1) % 60 === 0) cortesMedidos = 0;
          if (k === 1) F.iniciarMapaCaindo(sim);
          const inicio = performance.now();
          F.passo(sim);
          passos.push(performance.now() - inicio);
          const corte = sim.mapaCaindo.apagados !== anterior;
          anterior = sim.mapaCaindo.apagados;
          faltam.push(corte ? anterior : 0);
          if (k % 60 === 0) vivas.push([bolinhas - sim.sairam.length - sim.chegaram.length, sim.quedas.length]);
          if (!(corte && cortesMedidos < cortesPorSegundo) && (k - 1) % intervalo !== 0) continue;
          if (corte) cortesMedidos++;
          const agora = await proximoQuadro(), frente = frenteDoMapa(sim);
          if (quadroAnterior !== undefined) intervalos.push(agora - quadroAnterior);
          quadroAnterior = agora;
          for (const q of quadros) {
            const t = performance.now();
            q.desenhar(agora, frente);
            q.tempos.push([k, performance.now() - t]);
            if (corte) q.cortes.push(q.tempos.at(-1));
          }
        }
        if (sim.mapaCaindo.apagados !== sim.mapaCaindo.ordem.length) throw Error("Sobrou pista depois do minuto.");
        const assinatura = F.assinatura(sim), quedas = sim.quedas.length, comprimento = sim.mapaCaindo.comprimento;
        F.liberar(sim);
        return { passos, faltam, intervalos, assinatura, quedas, comprimento, amostrar, vivas,
          quadros: quadros.map(({ modo, camera, dpr, tempos, cortes }) => ({ modo, camera, dpr, tempos, cortes })) };
      }, { pista, bolinhas, impl, vistas, intervalo, cortesPorSegundo });
      assert.deepEqual(erros, []);
      const chave = `${pista}/${bolinhas}`, outra = assinaturas.get(chave);
      if (outra) assert.equal(resultado.assinatura, outra, chave);
      assinaturas.set(chave, resultado.assinatura);
      const prefixo = { pista, bolinhas, impl, repeticao };
      const registros = [], resumos = [];
      for (const { modo, camera, dpr, tempos, cortes } of resultado.quadros) {
        const chaveDaVista = { ...prefixo, modo, camera, dpr };
        const fisica = resumir(resultado.passos.slice(resultado.amostrar), resultado.passos.filter((_, k) => resultado.faltam[k]));
        const desenho = resumir(tempos.filter(([k]) => k > 0).map(([, t]) => t), cortes.map(([, t]) => t));
        resumos.push({ ...chaveDaVista, fisica, desenho, intervalo_raf: resumir(resultado.intervalos, []),
          assinatura: resultado.assinatura, quedas: resultado.quedas, comprimento: resultado.comprimento });
        for (let s = -5; s < 60; s++) {
          const segundo = s < 0 ? s : s + 1;
          const de = s * 60, ate = de + 60;
          const f = resumir(resultado.passos.slice(de + resultado.amostrar, ate + resultado.amostrar), []);
          const tomadas = tempos.filter(([k]) => k > de && k <= ate);
          const d = resumir(tomadas.map(([, t]) => t), []);
          const soma = resumir(tomadas.map(([k, t]) => resultado.passos[k + resultado.amostrar - 1] + t), []);
          const fs = { p50: f.p50, p95: f.p95, max: f.max, media: f.media };
          const ds = { p50: d.p50, p95: d.p95, max: d.max, media: d.media };
          const [vivas_no_fim, quedas] = resultado.vivas[s + 5];
          const [vivas_no_inicio, quedasAnteriores] = resultado.vivas[s + 4] || [bolinhas, 0];
          registros.push({ ...chaveDaVista, segundo, fisica_ms: fs, desenho_ms: ds, quadros_acima_16_7: d.acima_16_7,
            quadros_soma_acima_16_7: soma.acima_16_7, vivas_no_inicio, vivas_no_fim, quedas_no_segundo: quedas - quedasAnteriores,
            amostras_desenho_ms: tomadas.map(([, t]) => t) });
        }
      }
      await writeFile(`${arquivo}.tmp`, JSON.stringify(registros) + "\n");
      await rename(`${arquivo}.tmp`, arquivo);
      for (const resumo of resumos) console.log(JSON.stringify(resumo));
    }
  }
} finally {
  await browser.close();
}
