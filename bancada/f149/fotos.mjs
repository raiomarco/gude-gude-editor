// F149: guarda os PNGs da cena 1 (seta 2 s e solta), para ver onde diferem. uso: node fotos.mjs <pasta> <lado> <pista> <dpr> <rodada>
import { writeFileSync, mkdirSync } from "node:fs";
import { abrir, chrome, dormir, segurar, servir } from "./navegador.mjs";
const [pasta, lado, pista, dpr, r] = process.argv.slice(2); mkdirSync(pasta, { recursive: true });
const srv = await servir([lado]), { b } = await chrome("software");
try {
  const { page, cdp } = await abrir(b, srv.origem, lado, { pista, dpr: +dpr });
  await segurar(cdp, "ArrowRight"); await dormir(5500);
  await page.evaluate(() => { F.relogioFixo = 1e7; }); await dormir(800);
  writeFileSync(`${pasta}/${pista}-${lado}-${r}.png`, await page.screenshot());
  console.log(pista, lado, r, JSON.stringify(await page.evaluate(() => { const e = f149.estado(); return [e.x, e.y, e.passos, e.situacao]; })));
} finally { await b.close(); srv.fechar(); }
