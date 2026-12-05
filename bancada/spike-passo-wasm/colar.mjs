// Liga as exportações experimentais à cola gerada e reaplica as três
// leituras F1 de otimizado-2.7, descobrindo os aliases de cada build.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const pasta = process.argv[2];
const arquivo = `${pasta}/pkg2d/rapier_wasm2d.js`;
const fonte = readFileSync(arquivo, "utf8");

// O wasm-bindgen 0.2.92 alterna a ordem dos enums. Usa a ordem da F1b.
const ordem = ["RawMotorModel", "RawRigidBodyType", "RawFeatureType", "RawShapeType", "RawJointType", "RawJointAxis"];
const padrao = /^export const (Raw\w+) = Object\.freeze\(\{.*\}\);$/gm;
const declaracoes = [...fonte.matchAll(padrao)];
const porNome = new Map(declaracoes.map(([linha, nome]) => [nome, linha]));
if (declaracoes.length !== ordem.length || ordem.some((nome) => !porNome.has(nome))) {
  throw new Error("Enums do wasm-bindgen divergentes da F1b");
}
let i = 0;
writeFileSync(arquivo, fonte.replace(padrao, () => porNome.get(ordem[i++])));

function classe(nome) {
  const comeco = fonte.indexOf(`export class ${nome} {`);
  if (comeco < 0) throw new Error(`Classe ausente: ${nome}`);
  return fonte.slice(comeco, fonte.indexOf("\n}", comeco));
}
function getter(nome, campo, argumentos = "") {
  const padrao = new RegExp(`${campo}\\(${argumentos}\\) \\{\\s*const ret = wasm\\.(\\w+)\\(`);
  const resultado = classe(nome).match(padrao)?.[1];
  if (!resultado) throw new Error(`Getter ausente: ${nome}.${campo}`);
  return resultado;
}
const x = getter("RawVector", "get x"), y = getter("RawVector", "get y");
const theta = getter("RawRotation", "get angle");
const velocidade = getter("RawRigidBodySet", "rbLinvel", "handle");
const posicao = getter("RawRigidBodySet", "rbTranslation", "handle");

appendFileSync(arquivo, `
function gudeLerVetor(ptr, destino) {
    ptr >>>= 0;
    destino.x = wasm.${x}(ptr);
    destino.y = wasm.${y}(ptr);
    wasm.__wbg_rawvector_free(ptr);
    return destino;
}
export function gudeVelocidade(corpo, destino) {
    return gudeLerVetor(wasm.${velocidade}(corpo.rawSet.__wbg_ptr, corpo.handle), destino);
}
export function gudePosicao(corpo, destino) {
    return gudeLerVetor(wasm.${posicao}(corpo.rawSet.__wbg_ptr, corpo.handle), destino);
}
export function gudeAngulo(corpo) {
    const ptr = wasm.rawrigidbodyset_rbRotation(corpo.rawSet.__wbg_ptr, corpo.handle) >>> 0;
    const angulo = wasm.${theta}(ptr);
    wasm.__wbg_rawrotation_free(ptr);
    return angulo;
}
export function gudeMemoria() { return wasm.memory.buffer; }
`);

appendFileSync(`${arquivo.slice(0, -3)}.d.ts`, `
export function gudeVelocidade(corpo: unknown, destino: { x: number, y: number }): typeof destino;
export function gudePosicao(corpo: unknown, destino: { x: number, y: number }): typeof destino;
export function gudeAngulo(corpo: unknown): number;
export function gudeMemoria(): ArrayBuffer;
`);

appendFileSync(`${pasta}/gen2d/exports.ts`, `
import { RigidBody } from "./dynamics";
import { gudeVelocidade, gudePosicao, gudeAngulo } from "./raw";

Object.defineProperties(RigidBody.prototype, {
    velocidadeEm: { value: function (this: RigidBody, destino: { x: number, y: number }) { return gudeVelocidade(this, destino); }, configurable: true, writable: true },
    posicaoEm: { value: function (this: RigidBody, destino: { x: number, y: number }) { return gudePosicao(this, destino); }, configurable: true, writable: true },
    anguloSemWrapper: { value: function (this: RigidBody) { return gudeAngulo(this); }, configurable: true, writable: true },
});
`);
if (fonte.includes("export class RawForcasDaPista")) {
  appendFileSync(`${pasta}/gen2d/exports.ts`,
    'export { RawForcasDaPista as ForcasDaPista, gudeMemoria } from "./raw";\n');
}
