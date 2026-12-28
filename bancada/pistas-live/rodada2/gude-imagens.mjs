import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PISTAS, IDS } from "./gude-catalogo.mjs";
import { CHROME, PLAYWRIGHT } from "./gude-chrome.mjs";
import { montarECodificar, servirEditor } from "../gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const alvos = ids.length ? ids : IDS;
const dir = join(AQUI, "imagens");
mkdirSync(dir, { recursive: true });

const { chromium } = await import(pathToFileURL(PLAYWRIGHT).href);
const srv = await servirEditor();
const browser = await chromium.launch({
  headless: true,
  executablePath: CHROME,
  args: ["--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"],
});

async function abrirPorCodigo(page, texto) {
  await page.fill(".ext-campo", texto);
  await page.click(".ext-abrir button");
  await page.waitForFunction(() => !document.getElementById("ed-construcao").hidden, null, { timeout: 15000 });
}

async function esconderEditor(page) {
  await page.evaluate(() => {
    for (const id of ["ed-biblioteca", "ed-painel", "ed-ferramentas", "ed-gaveta", "ed-atalhos", "ed-barra", "ed-temas"]) {
      const e = document.getElementById(id);
      if (e) e.hidden = true;
    }
    for (const e of document.querySelectorAll("#ed-construcao header, #ed-construcao .barra, .ed-barra")) {
      e.hidden = true;
    }
  });
}

async function enquadrarPista(page) {
  await page.evaluate(() => {
    const ed = window.editorDeCima;
    if (!ed || !ed.analise || !ed.analise.pista) return;
    const c = ed.analise.pista.caixa;
    const w = innerWidth, h = innerHeight;
    const zoom = Math.min(w / (c.x2 - c.x1 + 80), h / (c.y2 - c.y1 + 80)) * 0.96;
    ed.cam.zoom = zoom;
    ed.cam.x = (c.x1 + c.x2) / 2;
    ed.cam.y = (c.y1 + c.y2) / 2;
  });
  await page.waitForTimeout(400);
}

async function close3d(page, x, y, zoom) {
  await page.evaluate(({ x, y, zoom }) => {
    const t = window.testeDoEditor;
    t.cam.x = x;
    t.cam.y = y;
    t.cam.zoom = zoom;
  }, { x, y, zoom });
  await page.waitForTimeout(350);
}

try {
  for (const id of alvos) {
    const montada = await montarECodificar(PISTAS[id]);
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${srv.origem}/index.html`, { waitUntil: "load" });
    await page.waitForSelector(".ext-campo");
    await abrirPorCodigo(page, montada.codigo);
    await esconderEditor(page);
    await page.evaluate(() => {
      for (const e of document.querySelectorAll("footer, .marca, #ed-versao, #ed-barra")) e.hidden = true;
      for (const e of document.querySelectorAll("body *")) {
        const t = (e.textContent || "").trim();
        if (e.children.length === 0 && /GUDE GUDE|Discord|Feedback/.test(t)) e.hidden = true;
      }
    });
    await enquadrarPista(page);
    await page.screenshot({ path: join(dir, `${id}-pista.png`), type: "png" });
    await page.evaluate(() => { document.getElementById("ed-barra").hidden = false; });
    await page.click("#ed-testar");
    await page.waitForSelector("#teste-externo:not([hidden])");
    await page.click('[data-modo="3d"]');
    const fechar = page.locator("#teste-aviso-fechar");
    if (await fechar.isVisible().catch(() => false)) await fechar.click();
    await page.fill("#teste-quantas", "200");
    await page.evaluate(() => {
      const b = document.querySelector('[data-velocidade="4"]');
      if (b) b.click();
    });
    await page.waitForFunction(() => window.testeDoEditor && window.testeDoEditor.modo === "3d", null, { timeout: 10000 });
    await page.click("#teste-largar");
    await page.evaluate(() => {
      for (const e of document.querySelectorAll("#teste-barra, #teste-aviso-3d, #teste-centralizar")) e.hidden = true;
    });
    const alvos3d = await page.evaluate(() => {
      const p = window.testeDoEditor.pista;
      const pts = [];
      for (const b of p.blocos) {
        if (!b.caixa) continue;
        pts.push({
          tipo: b.tipo,
          x: (b.caixa.x1 + b.caixa.x2) / 2,
          y: (b.caixa.y1 + b.caixa.y2) / 2,
        });
      }
      const especiais = pts.filter((q) => !["reta", "curva"].includes(q.tipo));
      const escolha = [];
      const pega = (tipo) => especiais.find((q) => q.tipo === tipo);
      for (const tipo of ["salao_pinos", "canhao", "roleta", "divisao", "juncao", "bifurcacao", "funil", "barreira", "portal", "comeco", "comeco_reto", "final", "arco"]) {
        const q = pega(tipo);
        if (q && escolha.length < 4) escolha.push(q);
      }
      while (escolha.length < 4 && pts.length) escolha.push(pts[Math.floor((escolha.length + 1) * pts.length / 5)]);
      return escolha.slice(0, 4);
    });
    const esperas = [8000, 16000, 26000, 38000];
    for (let i = 0; i < alvos3d.length; i++) {
      await page.waitForTimeout(i === 0 ? esperas[0] : esperas[i] - esperas[i - 1]);
      const a = alvos3d[i];
      await close3d(page, a.x, a.y, 1.35);
      await page.screenshot({ path: join(dir, `${id}-3d-${i + 1}.png`), type: "png" });
    }
    await ctx.close();
    console.log(JSON.stringify({ id, imagens: 1 + alvos3d.length, closes: alvos3d.map((a) => a.tipo) }));
  }
} finally {
  await browser.close();
  srv.fechar();
}
