import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PISTAS, IDS } from "./gude-catalogo.mjs";
import { montarECodificar, servirEditor } from "./gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PLAYWRIGHT = "/Users/mbenl/.local/share/busbar-mcp/node_modules/playwright-core/index.mjs";
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const alvos = ids.length ? ids : IDS;
const dir = join(AQUI, "imagens");
mkdirSync(dir, { recursive: true });

if (!existsSync(CHROME)) throw new Error("Chrome instalado não encontrado");
if (!existsSync(PLAYWRIGHT)) throw new Error("playwright-core já presente não encontrado");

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

async function limparEditor(page) {
  await page.evaluate(() => {
    for (const id of ["ed-biblioteca", "ed-painel", "ed-ferramentas", "ed-gaveta", "ed-atalhos"]) {
      const e = document.getElementById(id);
      if (e) e.hidden = true;
    }
    const g = document.getElementById("ed-gaveta");
    if (g) g.style.display = "none";
  });
  await page.keyboard.press("v");
  await page.waitForTimeout(500);
}

try {
  for (const id of alvos) {
    const montada = await montarECodificar(PISTAS[id]);
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(`${srv.origem}/index.html`, { waitUntil: "load" });
    await page.waitForSelector(".ext-campo");
    await abrirPorCodigo(page, montada.codigo);
    await limparEditor(page);
    await page.screenshot({ path: join(dir, `${id}-pista.png`), type: "png" });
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
    await page.keyboard.press("v");
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(dir, `${id}-3d-largada.png`), type: "png" });
    await page.click("#teste-largar");
    await page.waitForTimeout(2800);
    await page.keyboard.press("v");
    await page.screenshot({ path: join(dir, `${id}-3d-meio.png`), type: "png" });
    await page.waitForFunction(() => Number(document.getElementById("teste-chegaram")?.textContent || 0) >= 12, null, { timeout: 120000 });
    await page.keyboard.press("v");
    await page.screenshot({ path: join(dir, `${id}-3d-chegada.png`), type: "png" });
    const modo = await page.evaluate(() => ({ modo: window.testeDoEditor.modo, desenho: !!window.testeDoEditor.desenho }));
    await ctx.close();
    console.log(JSON.stringify({ id, imagens: 4, ...modo }));
  }
} finally {
  await browser.close();
  srv.fechar();
}
