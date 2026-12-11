import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [raiz] = process.argv.slice(2);
const carregar = (lado, arquivo) => import(pathToFileURL(join(raiz, lado, arquivo)));
const a = await carregar("base", "codigo.js"), b = await carregar("codificar", "codigo.js");
const B = await carregar("base", "blocos.js");
const { definicaoDaPista } = await carregar("bancada295", "bancada/pista.mjs");
const simples = [
  B.blocoNovo("comeco_reto", 1, 0, 0, 0),
  B.blocoNovo("reta", 2, 400, 0, 0),
  B.blocoNovo("reta", 3, 1400, 0, 0),
  B.blocoNovo("reta", 4, 400, 0, 90),
  B.blocoNovo("final", 5, 2400, 0, 0),
];
B.encaixar(simples[1], "entrada", 0, B.conexoesDoBloco(simples[0]).saida);
B.encaixar(simples[2], "entrada", 0, B.conexoesDoBloco(simples[1]).saida);
B.encaixar(simples[4], "entrada", 0, B.conexoesDoBloco(simples[2]).saida);

const casos = {
  "encaixes-e-sobreposicao": { nome: "Encaixes", tema: "classico", blocos: [simples[2], simples[0], simples[3], simples[1], simples[4]] },
  "portal-e-transicao": definicaoDaPista(B, "portal-s"),
  "botao-e-porta": definicaoDaPista(B, "botao-e-porta"),
  "pecas-v25": definicaoDaPista(B, "pecas-v25"),
  "200-pecas": { nome: "Bancada", tema: "classico", blocos: Array.from({ length: 200 }, (_, i) =>
    B.blocoNovo(i === 0 ? "comeco" : i === 199 ? "final" : "reta", i + 1,
      (i % 20) * 1400 - 14000, Math.floor(i / 20) * 1400, 0)) },
};
const sha = v => createHash("sha256").update(v).digest("hex");
const capturar = fn => {
  try { return { valor: fn() }; } catch (e) { return { erro: e.message, tipo: e.name }; }
};
for (const [caso, dados] of Object.entries(casos)) {
  for (const jogo of ["2.9", "2.95"]) {
    for (const modo of ["auto", "antigo", "curto", "aritmetico", "formato9"]) {
      const def = { ...dados, jogo };
      const opcoes = modo === "auto" ? {} : { so: modo };
      const x = capturar(() => a.codificar(def, "Bancada", opcoes));
      const y = capturar(() => b.codificar(def, "Bancada", opcoes));
      assert.deepEqual(x, y, [caso, jogo, modo].join("/"));
      if (typeof x.valor === "string") {
        const lido = a.decodificar(x.valor);
        assert.deepEqual(lido, b.decodificar(y.valor));
        console.log(JSON.stringify({ caso, jogo, modo, bytes: Buffer.byteLength(x.valor), versaoLida: lido.versao, sha256: sha(x.valor) }));
      } else {
        console.log(JSON.stringify({ caso, jogo, modo, retorno: x }));
      }
    }
  }
}
for (const arquivo of ["pistas-estresse/diagonal.txt", "pistas-estresse/funis.txt", "pistas-teste/codigo-fora-do-campo.txt"]) {
  const texto = readFileSync(join(raiz, "bancada295/bancada", arquivo), "utf8").trim();
  const x = capturar(() => a.decodificar(texto)), y = capturar(() => b.decodificar(texto));
  assert.deepEqual(x, y, arquivo);
  console.log(JSON.stringify({ legado: arquivo, versaoLida: x.valor?.versao, erro: x.erro, sha256: sha(texto) }));
}
