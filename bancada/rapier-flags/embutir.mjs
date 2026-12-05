// Extrai o WASM ou troca exclusivamente o bloco base64, conferindo a ABI.
import { readFileSync, writeFileSync } from "node:fs";

const [entrada, segundo, saida] = process.argv.slice(2);
const fonte = readFileSync(entrada, "utf8");
const padrao = /AGFzbQ[A-Za-z0-9+/=]{1000,}/g;
const blocos = fonte.match(padrao);
if (blocos?.length !== 1) throw new Error("Esperava um único WASM embutido.");
const original = Buffer.from(blocos[0], "base64");

if (saida) {
  const novo = readFileSync(segundo);
  const abi = (bytes) => {
    const modulo = new WebAssembly.Module(bytes);
    return ["imports", "exports"].map(metodo =>
      WebAssembly.Module[metodo](modulo).map(item => JSON.stringify(item)).sort());
  };
  if (JSON.stringify(abi(original)) !== JSON.stringify(abi(novo))) {
    throw new Error("Os imports ou exports do WASM mudaram.");
  }
  writeFileSync(saida, fonte.replace(padrao, novo.toString("base64")));
} else {
  writeFileSync(segundo, original);
}
