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

try {
  for (const id of alvos) {
    const montada = await montarECodificar(PISTAS[id]);
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${srv.origem}/index.html`, { waitUntil: "load" });
    await page.waitForSelector(".ext-campo");
    await page.fill(".ext-campo", montada.codigo);
    await page.click(".ext-abrir button");
    await page.waitForFunction(() => !document.getElementById("ed-construcao").hidden, null, { timeout: 15000 });
    await page.evaluate(() => {
      for (const e of document.querySelectorAll("#ed-construcao header, #ed-biblioteca, #ed-painel, #ed-ferramentas, #ed-gaveta, #ed-atalhos, footer, .marca, #ed-versao")) {
        e.hidden = true;
      }
      for (const e of document.querySelectorAll("body *")) {
        if (e.childNodes.length === 1 && /GUDE GUDE/.test(e.textContent || "") && e.children.length === 0) e.hidden = true;
      }
      const ed = window.editorDeCima;
      const c = ed.analise.pista.caixa;
      const zoom = Math.min(innerWidth / (c.x2 - c.x1 + 40), innerHeight / (c.y2 - c.y1 + 40)) * 0.98;
      ed.cam.zoom = zoom;
      ed.cam.x = (c.x1 + c.x2) / 2;
      ed.cam.y = (c.y1 + c.y2) / 2;
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(dir, `${id}-pista.png`), type: "png" });
    await ctx.close();
    console.log(JSON.stringify({ id, vista: "pista" }));
  }
} finally {
  await browser.close();
  srv.fechar();
}
