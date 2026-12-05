import { appendFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { setTimeout } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [arvores, destino, ...variantes] = process.argv.slice(2);
if (!destino) throw new Error("Informe o diretório das árvores, o JSONL e as variantes.");
const bench = fileURLToPath(new URL("../bench.mjs", import.meta.url));
const cpu = 18;
const ids = ["cima4", "cima3", "funis"];
const porGrupo = 4;
const grupos = variantes.length ? Array.from({ length: Math.ceil(variantes.length / porGrupo) },
  (_, i) => variantes.slice(i * porGrupo, (i + 1) * porGrupo)) : [[]];

function ocupacao() {
  const campos = readFileSync("/proc/stat", "utf8").match(/^cpu18\s+([^\n]+)/m)[1].trim().split(/\s+/).map(Number);
  return { total: campos.slice(0, 8).reduce((a, b) => a + b, 0), ocioso: campos[3] + campos[4] };
}

for (let rodada = 0; rodada < 5; rodada++) {
  for (let p = 0; p < ids.length; p++) {
    const pista = ids[(p + rodada) % ids.length];
    for (let g = 0; g < grupos.length; g++) {
      const grupo = (g + rodada) % grupos.length;
      const ordem = [...grupos[grupo]];
      if (ordem.length) ordem.push(...ordem.splice(0, rodada % ordem.length));
      if (rodada % 2) ordem.reverse();
      for (const variante of ["A", ...ordem, "AA"]) {
        const inicio = new Date().toISOString();
        const antes = ocupacao();
        await setTimeout(250);
        const depois = ocupacao();
        const delta = depois.total - antes.total;
        const cpuOcupada = delta ? 100 * (1 - (depois.ocioso - antes.ocioso) / delta) : null;
        const arvore = path.join(arvores, variante === "AA" ? "A" : variante);
        const r = spawnSync(process.execPath, [bench, arvore, pista, "1000", "10"], { encoding: "utf8" });
        const resultado = r.status === 0 ? JSON.parse(r.stdout) : null;
        appendFileSync(destino, JSON.stringify({
          inicio, pista, rodada: rodada + 1, grupo: grupo + 1, variante, cpu, cpuOcupada,
          status: r.status, sinal: r.signal, stderr: r.stderr, resultado,
        }) + "\n");
        if (!resultado) throw new Error(`${variante}/${pista}: ${r.stderr || r.error || r.signal}`);
      }
    }
  }
}
