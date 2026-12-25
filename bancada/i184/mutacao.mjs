// I160: o que muda na pista do EDITOR quando o Testar desenha em 3D? Compara cada lista da montagem antes e depois. uso: node mutacao.mjs <saida.jsonl> <pista> [lados]
import { appendFileSync } from "node:fs";
import { abrirPagina, abrirPista, chrome, clicar, rodar, servir } from "./comum.mjs";
const [saida, pista, lados = "V,C"] = process.argv.slice(2), srv = await servir(lados.split(",")), { b } = await chrome();
try {
  await Promise.all(lados.split(",").map(async (lado) => {
    const p = await abrirPagina(b, srv, lado, 1), { page } = p; await abrirPista(page, pista);
    await page.evaluate(() => { F.foto = () => i160.partes(); });
    const passos = []; let antes = await page.evaluate(() => F.foto());
    const ver = async (nome) => { const agora = await page.evaluate(() => F.foto()); passos.push([nome, Object.keys(agora).filter((k) => agora[k] !== antes[k]).map((k) => { let i = 0; const x = antes[k], y = agora[k]; while (i < x.length && x[i] === y[i]) i++; return { lista: k, antes: x.slice(Math.max(0, i - 60), i + 90), depois: y.slice(Math.max(0, i - 60), i + 90), tamanhos: [x.length, y.length] }; })]); antes = agora; };
    await clicar(p, "#ed-testar"); await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50 }); await rodar(page, 2); await ver("Testar aberto, 2D");
    const mesmaPista = await page.evaluate(() => testeDoEditor.pista.paredes === i160.crua().paredes);
    await clicar(p, '[data-modo="3d"]'); await rodar(page, 2); await ver("3D");
    await clicar(p, "#teste-largar"); await rodar(page, 60); await ver("largou, 60 passos"); await clicar(p, "#teste-voltar"); await rodar(page, 2, 200); await ver("de volta ao editor");
    const x = { prova: "mutacao", pista, lado, mesmaPista, passos }; appendFileSync(saida, JSON.stringify(x) + "\n"); console.log(JSON.stringify(x)); await p.ctx.close();
  }));
} finally { await b.close(); srv.fechar(); }
