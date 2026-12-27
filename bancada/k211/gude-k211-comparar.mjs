import fs from "node:fs";

const a = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const b = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const plantar = process.argv.includes("--plantar");

if (plantar && b.corpos?.[0] && b.corpos[0].viva) b.corpos[0].x = b.corpos[0].x + 1e-9;

function falha(msg) {
  console.log(JSON.stringify({ igual: false, motivo: msg }));
  process.exit(plantar ? 0 : 1);
}

if (a.erro || b.erro) falha(a.erro || b.erro);
if (a.assinatura !== b.assinatura) falha(`assinatura ${a.assinatura} != ${b.assinatura}`);
if (a.corpos.length !== b.corpos.length) falha("quantidade de corpos");
for (let i = 0; i < a.corpos.length; i++) {
  const x = a.corpos[i], y = b.corpos[i];
  for (const k of ["id", "viva", "chegou", "tempo", "x", "y", "g", "vx", "vy"]) {
    if (!(k in x) && !(k in y)) continue;
    if (!Object.is(x[k], y[k])) falha(`corpo ${i} ${k}: ${x[k]} != ${y[k]}`);
  }
}
if (plantar) {
  console.log(JSON.stringify({ igual: true, motivo: "controle plantado nao acusou" }));
  process.exit(1);
}
console.log(JSON.stringify({ igual: true, assinatura: a.assinatura, corpos: a.corpos.length }));
