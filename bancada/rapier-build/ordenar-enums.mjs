import { readFileSync, writeFileSync } from "node:fs";

// A ordem usada no bundle conferido. O wasm-bindgen 0.2.92 pode emitir
// as mesmas declarações em outra ordem a cada execução.
const ordem = [
  "RawMotorModel",
  "RawRigidBodyType",
  "RawFeatureType",
  "RawShapeType",
  "RawJointType",
  "RawJointAxis",
];

const [arquivo] = process.argv.slice(2);
const js = readFileSync(arquivo, "utf8");
const padrao = /^export const (Raw\w+) = Object\.freeze\(\{.*\}\);$/gm;
const declaracoes = [...js.matchAll(padrao)];
const porNome = new Map(declaracoes.map(([linha, nome]) => [nome, linha]));
if (declaracoes.length !== ordem.length || ordem.some((nome) => !porNome.has(nome))) {
  throw new Error("As declarações de enum divergem do wasm-bindgen 0.2.92 para Rapier 2D.");
}

let indice = 0;
writeFileSync(arquivo, js.replace(padrao, () => porNome.get(ordem[indice++])));
