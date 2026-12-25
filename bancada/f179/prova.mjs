// F179: prova em Node comparando a v2.97 (V) com a árvore pedida, linha a linha.
// uso: node bancada/f179/prova.mjs <árvore> <pista,pista,...> <semente> <sequências>
// Sai com 0 se tudo é igual e não montou mais que V; 1 se difere; 2 se um lado caiu.
import { spawn } from "node:child_process";
import os from "node:os";
import { fileURLToPath } from "node:url";

const [arvore, pistas, semente, quantas] = process.argv.slice(2);
if (!quantas) { console.error("uso: node prova.mjs <árvore> <pista,pista,...> <semente> <sequências>"); process.exit(2); }

const lado = (a, p) => new Promise((ok, erro) => {
  const f = spawn(process.execPath, [fileURLToPath(new URL("simular.mjs", import.meta.url)), a, p, semente, quantas]);
  let o = "", e = "";
  f.stdout.setEncoding("utf8").on("data", (d) => o += d);
  f.stderr.setEncoding("utf8").on("data", (d) => e += d);
  f.on("close", (c) => {
    if (c !== 0) return erro(new Error(`${a} ${p} caiu (${c}): ${e.trim().slice(-800)}`));
    const l = o.trimEnd().split("\n");
    ok({ fim: JSON.parse(l.pop()), linhas: l });
  });
});

let ruim = 0;
for (const p of pistas.split(",")) {
  const t0 = Date.now();
  let v, c;
  try { [v, c] = await Promise.all([lado("V", p), lado(arvore, p)]); }
  catch (e) { console.error(String(e.message)); process.exit(2); }
  let diferentes = Math.abs(v.linhas.length - c.linhas.length), primeira = null;
  for (let i = 0; i < Math.min(v.linhas.length, c.linhas.length); i++) if (v.linhas[i] !== c.linhas[i]) {
    diferentes++;
    if (!primeira) {
      const a = v.linhas[i].split(" "), b = c.linhas[i].split(" ");
      primeira = {
        linha: a.slice(0, 2).join(" "),
        antes: v.linhas.slice(Math.max(0, i - 4), i).map((x) => x.split(" ").slice(0, 2).join(" ")),
        campos: a.filter((x, k) => x !== b[k]).map((x) => x.split("=")[0]),
      };
    }
  }
  const montouMais = c.fim.cont.completas > v.fim.cont.completas || c.fim.cont.rapidas > v.fim.cont.rapidas;
  if (diferentes || montouMais) ruim++;
  console.log(JSON.stringify({
    arvore, pista: p, semente: +semente, sequencias: +quantas,
    linhas: v.linhas.length, diferentes, primeira,
    montagens: { V: v.fim.cont, [arvore === "V" ? "V2" : arvore]: c.fim.cont },
    montouMais, cobertura: v.fim.cobertura,
    segundos: +((Date.now() - t0) / 1000).toFixed(1),
    load1: +os.loadavg()[0].toFixed(1),
  }));
}
console.log(ruim ? `DIFERENTE em ${ruim} pista(s)` : "IGUAL");
process.exit(ruim ? 1 : 0);
