// I160: a candidata como no GitHub Pages, em /gude-gude-editor/, sem sonda e com o relógio normal: abre, cola um código, testa em 2D e 3D e volta. Confere 404, console e pedidos fora da pasta.
// uso: node subpasta.mjs <saida.jsonl> <código da pista> [pasta das fotos]
import { appendFileSync, writeFileSync } from "node:fs";
import { chrome, servir } from "./comum.mjs";
const [saida, codigo, png] = process.argv.slice(2), PASTA = "/gude-gude-editor/", srv = await servir(["gude-gude-editor"]), { b, info } = await chrome(), r = [];
try {
  for (const busca of ["", "?worker=1"]) {   // (a física em segundo plano é opcional: só com ?worker=1)
    srv.pedidos.length = 0; const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage(), console_ = [], erros = [], foto = async (n) => { if (png) writeFileSync(`${png}/subpasta${busca ? "-worker" : ""}-${n}.png`, await page.screenshot()); };
    page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`)); page.on("pageerror", (e) => erros.push(e.message));
    await page.goto(srv.origem + PASTA + busca, { waitUntil: "load" }); await page.fill(".ext-campo", codigo); await foto("1"); await page.click(".ext-abrir button"); await page.waitForSelector("#ed-construcao:not([hidden])", { state: "attached", timeout: 10000 }); await page.waitForTimeout(500); await foto("2");
    await page.click("#ed-testar"); await page.waitForFunction(() => testeDoEditor.sim, null, { timeout: 30000 }); await page.click("#teste-largar"); await page.waitForTimeout(3000); const a = await page.evaluate(() => [testeDoEditor.sim.passos, testeDoEditor.sim.largou, !!testeDoEditor.motor]);
    await page.click('[data-modo="3d"]'); await page.waitForTimeout(2000); await foto("3"); const c = await page.evaluate(() => [testeDoEditor.sim.passos, testeDoEditor.modo, testeDoEditor.sim.bolinhas.filter((b) => b.viva).length]);
    await page.click("#teste-voltar"); const voltou = await page.isVisible("#ed-barra"); await page.waitForTimeout(300);
    const x = { prova: "subpasta", busca, ...info, passosEm2D: a, em3D: c, voltou, pedidos: srv.pedidos.length, naoAchados: srv.pedidos.filter(([, s]) => s !== 200), foraDaPasta: srv.pedidos.filter(([p]) => !p.startsWith(PASTA)), console: console_, erros };
    x.passou = a[0] > 30 && a[1] && a[2] === !!busca && c[0] > a[0] && c[1] === "3d" && c[2] > 0 && voltou && !x.naoAchados.length && !x.foraDaPasta.length && !erros.length && !console_.some((t) => /^(error|warning)/.test(t));
    r.push(x); appendFileSync(saida, JSON.stringify(x) + "\n"); console.log(JSON.stringify(x)); await ctx.close();
  }
} finally { await b.close(); srv.fechar(); }
process.exitCode = r.every((x) => x.passou) ? 0 : 1;
