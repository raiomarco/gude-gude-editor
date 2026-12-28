import { pathToFileURL } from "node:url";
import { servirEditor } from "../pistas-live/gude-pista.mjs";
import { pistaFinal } from "./motor.mjs";

export async function noEditor(nome, args, signal) {
  const { largura = 1280, segundo } = args;
  if (!Number.isInteger(largura) || largura < 480 || largura > 1920)
    return { erro: "largura deve ser inteira, de 480 a 1920 pixels." };
  if (segundo !== undefined && (!Number.isFinite(segundo) || segundo < 0 || segundo > 120))
    return { erro: "segundo deve estar entre 0 e 120." };
  const base = await pistaFinal(args);
  if (base.erro) return base;
  const { CHROME, PLAYWRIGHT } = await import("../pistas-live/rodada2/gude-chrome.mjs");
  const { chromium } = await import(pathToFileURL(PLAYWRIGHT).href);
  const erros = [];
  let srv, browser;
  const cancelar = () => { browser?.close().catch(() => {}); };
  signal.addEventListener("abort", cancelar, { once: true });
  try {
    signal.throwIfAborted();
    browser = await chromium.launch({
      headless: true, executablePath: CHROME, timeout: 15000,
      args: ["--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"],
    });
    signal.throwIfAborted();
    srv = await servirEditor();
    const page = await browser.newPage({ viewport: { width: largura, height: Math.round(largura * 0.625) } });
    page.setDefaultTimeout(15000);
    page.on("pageerror", e => erros.push(e.message));
    page.on("console", msg => { if (msg.type() === "error") erros.push(msg.text()); });
    await page.goto(srv.origem);
    await page.fill(".ext-campo", base.texto);
    await page.click(".ext-abrir button");
    await page.waitForSelector("#ed-tela");
    if (nome === "testar_no_editor") return await testar(page, base, erros);
    const data = segundo === undefined ? await page.evaluate(vistaDeCima) : await page.evaluate(corrida, segundo);
    if (erros.length) throw new Error("Erro ao desenhar a pista.");
    if (data.length > 4 * 1024 * 1024) throw new Error("PNG acima de 3 MiB. Reduza a largura.");
    return { content: [{ type: "image", mimeType: "image/png", data }] };
  } catch (e) {
    return { erro: e.message, erros };
  } finally {
    signal.removeEventListener("abort", cancelar);
    srv?.fechar();
    await browser?.close();
  }
}

async function vistaDeCima() {
  const { cam, analise } = window.editorDeCima;
  const { x1, x2, y1, y2 } = analise.pista.caixa;
  cam.x = (x1 + x2) / 2;
  cam.y = (y1 + y2) / 2;
  cam.zoom = 0.94 * Math.min(innerWidth / (x2 - x1 + 80), innerHeight / (y2 - y1 + 80));
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return document.querySelector("#ed-tela").toDataURL().split(",")[1];
}

// Executada no Chrome. Avança em passos fixos, sem depender da taxa de quadros.
async function corrida(segundo) {
  const { default: rapier } = await import("/rapier2d-compat-0.14.0.es.js");
  const f = await import("/fisica.js");
  const d = await import("/desenho.js");
  await rapier.init();
  const { pista } = window.editorDeCima.analise;
  const sim = f.criarSimulacao(rapier, pista, { quantas: 200, semente: 1 });
  try {
    sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
    f.largar(sim);
    for (let i = 0; i < Math.round(segundo / f.PASSO); i++) {
      f.passo(sim);
      if (sim.chegaram.length + sim.sairam.length === sim.bolinhas.length)
        throw new Error("A corrida já terminou. Escolha um segundo anterior.");
    }
    const vivas = sim.bolinhas.filter(b => b.viva);
    // Centro no grupo mais denso, sem puxar a câmera para uma retardatária.
    const grupos = vivas.map(a => vivas.filter(b => Math.abs(a.x-b.x) < 420 && Math.abs(a.y-b.y) < 250));
    const grupo = grupos.reduce((a, b) => a.length >= b.length ? a : b);
    const xs = grupo.map(b => b.x), ys = grupo.map(b => b.y);
    const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
    const w = innerWidth, h = innerHeight;
    const cam = { x: (x1+x2)/2, y: (y1+y2)/2, zoom: Math.min(w/(x2-x1+240), h/(y2-y1+240), w/640) };
    const tela = document.createElement("canvas");
    tela.width = w;
    tela.height = h;
    const desenho = d.criarDesenho(pista, { ...d.VISUAL_PADRAO, tema: pista.tema });
    d.desenharQuadro(desenho, tela.getContext("2d"), cam, w, h, 1, sim, 1, segundo * 1000);
    return tela.toDataURL().split(",")[1];
  } finally {
    f.liberar(sim);
  }
}

async function testar(page, { texto, def }, erros) {
  await page.click("#ed-salvar");
  await page.click("#falta-testar-ok");
  await page.click('[data-velocidade="8"]');
  await page.fill("#teste-quantas", "300");
  await page.click("#teste-largar");
  await page.waitForSelector("#teste-fim:not([hidden]), #teste-situacao.erro:not([hidden])", { timeout: 240000 });
  const fim = await page.locator("#teste-fim:visible, #teste-situacao.erro:visible").first().innerText();
  if (!fim.includes("Teste completo")) return { passou: false, fim, erros, codigoIgual: null };
  await page.fill("#nomes-pista", def.nome);
  await page.fill("#nomes-autor", def.autor);
  await page.click("#nomes-ok");
  const gerado = await page.inputValue("#codigo-texto");
  const codigoIgual = gerado === texto.replace(/\s+/g, "");
  return { passou: !!gerado && !erros.length, fim, erros, codigoIgual, gerado };
}
