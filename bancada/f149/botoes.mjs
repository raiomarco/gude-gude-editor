// F149: por que 25 a 33 pixels dos botões ao lado diferem? Foto antes e depois de mandar o Chrome redesenhar só os botões. Lugar exato dos botões ao lado da peça depois da cena 1. uso: node botoes.mjs <lado> <pista>
import { createHash } from "node:crypto";
import { abrir, chrome, dormir, segurar, servir } from "./navegador.mjs";
const [lado, pista] = process.argv.slice(2), srv = await servir([lado]), { b } = await chrome("software");
try {
  const { page, cdp } = await abrir(b, srv.origem, lado, { pista, dpr: 1 });
  const ler = () => page.evaluate(() => { const c = document.getElementById("ed-opcoes-lado"), r = c.getBoundingClientRect(), s = getComputedStyle(c); return [c.style.left, c.style.top, r.x, r.y, s.transition, s.transform, s.willChange, [...c.querySelectorAll("button")].map((q) => q.className + ":" + getComputedStyle(q).transition.slice(0, 60)).slice(0, 2)]; });
  console.log(lado, "antes", JSON.stringify(await ler()));
  await segurar(cdp, "ArrowRight"); await dormir(5500); console.log(lado, "depois", JSON.stringify((await ler()).slice(0, 4)));
  await page.evaluate(() => { F.relogioFixo = 1e7; }); await dormir(800);
  const foto = async () => createHash("sha256").update(await page.screenshot()).digest("hex").slice(0, 12), a = await foto();
  await page.evaluate(() => { document.getElementById("ed-opcoes-lado").style.display = "none"; }); await dormir(300); const sem = await foto();
  await page.evaluate(() => { document.getElementById("ed-opcoes-lado").style.display = ""; }); await dormir(300);
  console.log(lado, pista, "como ficou", a, "| sem os botões", sem, "| redesenhados", await foto());
} finally { await b.close(); srv.fechar(); }
