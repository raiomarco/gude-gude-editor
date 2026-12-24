// I160: a barra do Testar varia sozinha? Chega a «recomeçado» N vezes em cada lado e conta cada imagem, crua e com a barra escondida e redesenhada.
// uso: node barra.mjs <saida.jsonl> [vezes]
import { appendFileSync } from "node:fs";
import { abrirPagina, abrirPista, chrome, clicar, foto, mouse, rodar, servir } from "./comum.mjs";
import { diferenca } from "./png.mjs";
const [saida, n = "8"] = process.argv.slice(2), srv = await servir(["V", "C"]), { b } = await chrome(), taxa = { crua: {}, redesenhada: {} }, png = {};
async function uma(lado) {
  const p = await abrirPagina(b, srv, lado, 1), { page, cdp } = p, l = [], longe = [3, 400];
  await abrirPista(page, "cima1"); await clicar(p, "#ed-testar"); await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50 }); await rodar(page, 2);
  await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await rodar(page, 45);
  await clicar(p, "#teste-recomecar"); await rodar(page, 3); await clicar(p, "#teste-largar"); await mouse(cdp, "mouseMoved", longe); await page.evaluate(() => F.ate(120));
  p.cru = true; await foto(p, "crua", l); p.cru = false; await foto(p, "redesenhada", l);
  for (const x of l) { (taxa[x.nome][x.sha] ??= { V: 0, C: 0 })[lado]++; png[x.nome + x.sha] ??= x.png; }
  await p.ctx.close();
}
try { for (let k = 0; k < +n; k += 2) await Promise.all(["V", "C", "V", "C"].map(uma)); } finally { await b.close(); srv.fechar(); }
const h = Object.keys(taxa.crua), onde = h.length > 1 ? h.slice(1).map((x) => diferenca(png["crua" + h[0]], png["crua" + x])) : [];
const x = { prova: "barra", vezesPorLado: 2 * Math.ceil(+n / 2), taxa, onde }; appendFileSync(saida, JSON.stringify(x) + "\n"); console.log(JSON.stringify(x));
