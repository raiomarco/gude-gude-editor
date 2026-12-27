import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

// Os mesmos objetos da série por software (aud/v300-tempos, a5bf4d54).
export const versoes = {
  base: "4c7ba5b6d39065fd809c0df58795f2675fa250b7",
  "cores-canhao": "419183d62eb350d541e33df052937ac899ba4a41",
  "arrasto-reuso": "169ea63ad1c5e3fae65f08302cf00e0a4aec81b7",
  "desenho-cache": "65ba5baaf8142050768063ac702d6792909c4261",
  "canhao-indice": "6e0bb106983e807bfac06c79e749adc2189f0b7a",
};
export const acervo = "c882651ea451998439ade5702f07a908e7607a01";
// 17 repetições dos seis cenários cabem em 19 min com pelo menos 3 min de margem (RODAR.md).
const repeticoes = 17;
export const casos = [
  ["cores-canhao", ["canhoes-198", "tudo-caro"], ["quadro", "primeiro"], repeticoes],
  ["arrasto-reuso", ["canhoes-198", "tudo-caro"], ["quadro1"], repeticoes],
  ["desenho-cache", ["cima1"], ["reabrir", "zoom"], repeticoes],
  ["canhao-indice", ["canhoes-198"], ["primeiro"], repeticoes],
];
export function plano(lote) {
  assert(["placa", "ensaio", "placa2", "ensaio2"].includes(lote));
  const segunda = lote.endsWith("2");
  const serie = segunda
    ? ["canhao-indice", "arrasto-reuso"].map(pr => casos.find(c => c[0] === pr))
    : casos;
  const fila = [];
  for (const [pr, pistas, campos, n] of serie) {
    for (let i = 1; i <= (lote.startsWith("ensaio") ? 1 : n); i++) {
      for (const pista of segunda ? ["canhoes-198"] : pistas) {
        const nome = [lote, pr, pista, String(i).padStart(2, "0")].join("-");
        fila.push({ nome, pr, pista, campos, i });
      }
    }
  }
  return fila;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(plano(process.argv[2])));
