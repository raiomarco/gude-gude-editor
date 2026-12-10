import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { PISTAS_OFICIAIS, montarPista, distanciaNoCaminho } from "../fontes/a/blocos.js";
import { lugaresNoCheckpoint } from "../fontes/a/fisica.js";

const fontes = Object.entries(PISTAS_OFICIAIS).map(([id, def]) => ({id, def, tipo: "oficial"}));
for (const tipo of ["pistas-teste", "pistas-estresse"]) {
  const pasta = new URL("../refs/bancada/" + tipo + "/", import.meta.url);
  for (const nome of readdirSync(pasta).filter(nome => nome.endsWith(".json")).sort()) {
    fontes.push({id: nome.slice(0, -5), def: JSON.parse(readFileSync(new URL(nome, pasta))), tipo});
  }
}
for (const caso of fontes) {
  const { id, def } = caso;
  const {pista, ok, erros} = montarPista(def, {quantas: 1000});
  if (!ok) {
    caso.erros = erros.map(e => e.texto);
    continue;
  }
  const originais = (def.checkpoints || []).filter(Array.isArray);
  const alvos = pista.blocos.filter(b => b.entrada?.p && b.saida?.p).map(b => b.entrada.p);
  const bandeiras = originais.length ? originais : [];
  for (const proporcao of [0.88, 0.5, 0.2]) {
    if (originais.length) break;
    const alvo = Math.round((alvos.length - 1) * proporcao);
    const vizinhos = alvos.slice().sort((a, b) => Math.abs(alvos.indexOf(a) - alvo) - Math.abs(alvos.indexOf(b) - alvo));
    const ponto = vizinhos.find(p => bandeiras.every(q => Math.hypot(p[0]-q[0], p[1]-q[1]) > 40)
      && lugaresNoCheckpoint(pista, p, 30).length === 30);
    if (ponto) bandeiras.push(ponto);
  }
  assert(bandeiras.length, id);
  caso.origem = originais.length ? "gravadas" : "inseridas";
  def.checkpoints = bandeiras.sort((a,b) => distanciaNoCaminho(pista, a) - distanciaNoCaminho(pista, b));
  console.log(JSON.stringify({ id, tipo: caso.tipo, origem: caso.origem, bandeiras: def.checkpoints }));
}
writeFileSync(new URL("../pistas.json", import.meta.url), JSON.stringify(fontes));
for (const {id, erros} of fontes) if (erros) console.log(JSON.stringify({id, erros}));
