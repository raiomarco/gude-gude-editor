import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PISTAS, IDS } from "./gude-catalogo.mjs";
import { AUTOR, carregarMotor, montarECodificar, servirEditor } from "./gude-pista.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PLAYWRIGHT = "/Users/mbenl/.local/share/busbar-mcp/node_modules/playwright-core/index.mjs";
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const alvos = ids.length ? ids : IDS;

if (!existsSync(CHROME)) throw new Error("Chrome instalado não encontrado");
if (!existsSync(PLAYWRIGHT)) throw new Error("playwright-core já presente não encontrado");

const { chromium } = await import(pathToFileURL(PLAYWRIGHT).href);
const { codigo } = await carregarMotor();
const srv = await servirEditor();
const browser = await chromium.launch({
  headless: true,
  executablePath: CHROME,
  args: ["--mute-audio", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"],
});

const resultado = { chrome: browser.version(), pistas: {} };

async function abrirPorCodigo(page, texto) {
  await page.fill(".ext-campo", texto);
  await page.click(".ext-abrir button");
  await page.waitForFunction(() => !document.getElementById("ed-construcao").hidden, null, { timeout: 15000 });
}

try {
  for (const id of alvos) {
    const montada = await montarECodificar(PISTAS[id]);
    if (!montada.ok) throw new Error(`${id} inválida antes do Chrome`);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(e.message));
    await page.goto(`${srv.origem}/index.html`, { waitUntil: "load" });
    await page.waitForSelector(".ext-campo");
    await abrirPorCodigo(page, montada.codigo);
    const situacao = await page.locator("#ed-situacao").innerText();
    const classe = await page.locator("#ed-situacao").getAttribute("class");
    await page.click("#ed-salvar");
    await page.waitForSelector("#falta-testar:not([hidden])", { timeout: 8000 });
    await page.click("#falta-testar-ok");
    await page.waitForSelector("#teste-externo:not([hidden])", { timeout: 15000 });
    await page.click('[data-velocidade="8"]');
    await page.fill("#teste-quantas", "300");
    await page.click("#teste-largar");
    await page.waitForFunction(() => {
      const fim = document.getElementById("teste-fim");
      return fim && !fim.hidden && /Teste completo/.test(fim.textContent || "");
    }, null, { timeout: 180000 });
    const fim = await page.locator("#teste-fim").innerText();
    await page.waitForSelector("#nomes-externo:not([hidden])", { timeout: 15000 });
    await page.fill("#nomes-pista", PISTAS[id].nome);
    await page.fill("#nomes-autor", AUTOR);
    await page.click("#nomes-ok");
    await page.waitForSelector("#codigo-externo:not([hidden])", { timeout: 10000 });
    const gerado = await page.inputValue("#codigo-texto");
    const volta = codigo.lerPista(gerado);
    const igual = volta.pista.blocos.length === montada.definicao.blocos.length
      && volta.pista.nome === PISTAS[id].nome;
    resultado.pistas[id] = {
      situacao,
      classe,
      fim,
      gerado,
      letras: gerado.length,
      pecas: volta.pista.blocos.length,
      igualAoMontado: gerado.replace(/\s+/g, "") === montada.codigo.replace(/\s+/g, ""),
      abriuDeVolta: igual,
      erros,
    };
    mkdirSync(join(AQUI, "codigos"), { recursive: true });
    writeFileSync(join(AQUI, "codigos", `${id}.txt`), gerado + "\n");
    await ctx.close();
    console.log(JSON.stringify({ id, situacao, classe, fim, letras: gerado.length, igualAoMontado: resultado.pistas[id].igualAoMontado, erros }));
  }
} finally {
  await browser.close();
  srv.fechar();
}

writeFileSync(join(AQUI, "dados", "prova-chrome.json"), JSON.stringify(resultado, null, 2));
const falhou = Object.values(resultado.pistas).some((p) => p.classe !== "ok" || !/Teste completo/.test(p.fim) || !p.abriuDeVolta || p.erros.length);
if (falhou) process.exit(1);
