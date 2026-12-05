// Troca só o WASM em base64. O pacote acima e o arquivo do jogo continuam
// falando a mesma ABI, inclusive nas leituras diretas do passo otimizado.
import { readFileSync, writeFileSync } from "node:fs";

const [entrada, binario, saida] = process.argv.slice(2);
const fonte = readFileSync(entrada, "utf8"), novo = readFileSync(binario);
const padrao = /AGFzbQ[A-Za-z0-9+/=]{1000,}/g;
const blocos = fonte.match(padrao);
if (blocos?.length !== 1) throw new Error("Esperava um único WASM embutido.");
const a = new WebAssembly.Module(Buffer.from(blocos[0], "base64")), b = new WebAssembly.Module(novo);
for (const metodo of ["imports", "exports"]) {
  const abi = (m) => JSON.stringify(WebAssembly.Module[metodo](m).map((item) => JSON.stringify(item)).sort());
  if (abi(a) !== abi(b)) throw new Error(`Diferença de ABI em ${metodo}.`);
}
const aviso = "/*! Rapier 2D (Dimforge, Apache-2.0) com alterações na detecção de contatos. */";
writeFileSync(saida, `${aviso}\n${fonte.replace(padrao, novo.toString("base64"))}`);
