// F151 e F152, prova: o mesmo roteiro na v2.97 (V) e na árvore pedida, comparado linha a linha.
// uso: node bancada/f151/prova.mjs <árvore> <pista,pista,...> <semente> <sequências>     árvores D e D1 a D7: simular.mjs (F152)
//      node bancada/f151/prova.mjs <árvore> <pista,pista,...> <parte> <partes>           árvores J e J1 a J3: juntas.mjs (F151), partes de 1 a N
//      V compara a v2.97 com ela mesma; com --juntas no fim, no roteiro da F151.
// Sai com 0 se tudo é igual e a árvore não montou mais que a v2.97; com 1 se algo difere; com 2 se um lado caiu.
import { spawn } from "node:child_process";
import os from "node:os";
import { fileURLToPath } from "node:url";
const juntas = process.argv.includes("--juntas"), [arvore, pistas, a3, a4] = process.argv.slice(2).filter((x) => x !== "--juntas");
if (!a4) { console.error("uso: node prova.mjs <árvore> <pistas> <semente> <sequências> (ou <parte> <partes>, na F151)"); process.exit(2); }
const roteiro = juntas || arvore.startsWith("J") ? "juntas.mjs" : "simular.mjs";
const lado = (a, p) => new Promise((ok, erro) => {
  const f = spawn(process.execPath, [fileURLToPath(new URL(roteiro, import.meta.url)), a, p, a3, a4]); let o = "", e = "";
  f.stdout.setEncoding("utf8").on("data", (d) => o += d); f.stderr.setEncoding("utf8").on("data", (d) => e += d);
  f.on("close", (c) => { if (c !== 0) return erro(new Error(`${a} ${p} caiu (${c}): ${e.trim().slice(-800)}`)); const l = o.trimEnd().split("\n"); ok({ fim: JSON.parse(l.pop()), linhas: l }); });
});
let ruim = 0;
for (const p of pistas.split(",")) {
  const t0 = Date.now(); let v, c;
  try { [v, c] = await Promise.all([lado("V", p), lado(arvore, p)]); } catch (e) { console.error(String(e.message)); process.exit(2); }
  let diferentes = Math.abs(v.linhas.length - c.linhas.length), primeira = null;
  for (let i = 0; i < Math.min(v.linhas.length, c.linhas.length); i++) if (v.linhas[i] !== c.linhas[i]) {
    diferentes++;
    if (!primeira) { const a = v.linhas[i].split(" "), b = c.linhas[i].split(" "); primeira = { linha: a.slice(0, 2).join(" "), antes: v.linhas.slice(Math.max(0, i - 4), i).map((x) => x.split(" ").slice(0, 2).join(" ")), campos: a.filter((x, k) => x !== b[k]).map((x) => x.split("=")[0]) }; }
  }
  const montouMais = c.fim.cont.completas > v.fim.cont.completas || c.fim.cont.rapidas > v.fim.cont.rapidas, outraCobertura = JSON.stringify(v.fim.cobertura) !== JSON.stringify(c.fim.cobertura);
  if (diferentes || montouMais || outraCobertura) ruim++;
  console.log(JSON.stringify({ arvore, roteiro, pista: p, args: [+a3, +a4], linhas: v.linhas.length, diferentes, primeira, montagens: { V: v.fim.cont, [arvore === "V" ? "V2" : arvore]: c.fim.cont }, montouMais, outraCobertura, cobertura: v.fim.cobertura, segundos: +((Date.now() - t0) / 1000).toFixed(1), load1: +os.loadavg()[0].toFixed(1) }));
}
console.log(ruim ? `DIFERENTE em ${ruim} pista(s)` : "IGUAL");
process.exit(ruim ? 1 : 0);
