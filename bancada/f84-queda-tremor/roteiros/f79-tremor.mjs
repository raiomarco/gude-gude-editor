import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const [arquivo] = process.argv.slice(2);
const texto = readFileSync(arquivo, "utf8");
const ponto = "    if (queda && proximo < 6 && sim.passos - passos >= f69.cortes[proximo].fim && !cortando) {";
assert(texto.includes(ponto));
writeFileSync(arquivo, texto.replace(ponto, `    const seguinte = queda && f69.cortes[proximo];
    const falta = seguinte && seguinte.fim - (sim.passos - passos);
    f69.tremendo = seguinte && falta > 0 && falta <= 8
      ? [{ id: seguinte.id, forca: 1 - falta / 9, h: proximo * 0.618 }]
      : [];
    quadros.at(-1).tremendo = f69.tremendo.map(t => t.id);
${ponto}`));
