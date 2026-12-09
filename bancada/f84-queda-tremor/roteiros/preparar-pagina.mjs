import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
const arquivo = join(pasta, "iframes/testar.mjs");
let texto = readFileSync(arquivo, "utf8");
function substituir(antes, depois) {
  assert(texto.includes(antes), antes);
  texto = texto.replace(antes, depois);
}
substituir("      for (const pista of ['cima4'])", `      for (const custo of (process.env.F84_PAGINA_CUSTOS ?? "2,9").split(",").map(Number)) for (const pista of ['cima4'])`);
substituir("            if (!endereco.endsWith('/externo.js')) return rota.continue();", `            const arquivo = new URL(endereco).pathname.split("/").at(-1);
            if (!["externo.js", "blocos.js", "desenho.js"].includes(arquivo)) return rota.continue();`);
substituir("            const js = await resposta.text();", `            let js = await resposta.text();
            if (arquivo === "blocos.js") {
              const ponto = "pista.msDosEncontros = encontros ? performance.now() - t0 : 0;";
              assert(js.includes(ponto));
              js = js.replace(ponto, "pista.msDosEncontros = encontros ? (globalThis.f84Custo ?? performance.now() - t0) : 0;");
            }
            if (arquivo === "desenho.js") {
              const limite = "agora - d.inicioDoQuadro > TEMPO_DOS_LADRILHOS";
              const sobra = "performance.now() - (d.inicioDoQuadro ?? agora) < TEMPO_DOS_LADRILHOS / 2";
              assert(js.includes(limite) && js.includes(sobra));
              js = js.replace(limite, "globalThis.f84Custo > TEMPO_DOS_LADRILHOS")
                     .replace(sobra, "globalThis.f84Custo < TEMPO_DOS_LADRILHOS / 2");
            }
            if (arquivo !== "externo.js") return rota.fulfill({ response: resposta, body: js });`);
substituir("          await pagina.addInitScript(instalarRelogio);", `          await pagina.addInitScript(instalarRelogio);
          await pagina.addInitScript(valor => { globalThis.f84Custo = valor; }, custo);`);
substituir("memoryMax, cpus, pista, modo, worker, queda, seguir, erros, tomadas", "memoryMax, cpus, pista, modo, worker, queda, seguir, custo, erros, tomadas");
writeFileSync(arquivo, texto);
