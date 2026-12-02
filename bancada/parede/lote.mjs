// Uso: taskset -c 16-18 node bancada/parede/lote.mjs URL PASTA [repetições] [intervalo] [vistas] [pistas]
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [url, pasta, repeticoes = "5", intervalo = "30", vistas = ".", pistas = "."] = process.argv.slice(2);
if (new URL(url).hostname !== "127.0.0.1" || !pasta) throw Error("Passe um servidor local e a pasta de dados");
mkdirSync(pasta, { recursive: true });
const programa = fileURLToPath(new URL("./curvas.mjs", import.meta.url)), incluir = new RegExp(pistas);
for (const pista of ["cima4", "cima1", "cima2", "cima3"]) {
  if (!incluir.test(pista)) continue;
  for (let r = 1; r <= Number(repeticoes); r++) {
    const metodos = r % 2 ? ["a", "b", "c", "d"] : ["d", "c", "b", "a"];
    for (const n of [0, 1000, 200]) for (const metodo of metodos) {
      const arquivo = join(pasta, `curvas-${pista}-${n}-${metodo}-r${r}.json`);
      if (existsSync(arquivo)) continue;
      const resultado = spawnSync(process.execPath, [programa, url, pista, String(n), metodo, String(r), arquivo, intervalo, vistas],
        { stdio: "inherit" });
      if (resultado.error) throw resultado.error;
      if (resultado.status !== 0) process.exit(resultado.status ?? 1);
    }
  }
}
