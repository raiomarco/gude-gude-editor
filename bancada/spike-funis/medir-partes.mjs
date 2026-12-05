// Matriz da v2.7 na CPU 20. Cada rodada contém a mesma corrida nas quatro versões.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { hostname, loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { SEMENTE } from "../pista.mjs";

const [base, js, rapier, ambos, opcao, recibo, ...extras] = process.argv.slice(2);
if (!base || !js || !rapier || !ambos || extras.length || (opcao && (opcao !== "--retomar" || !recibo))) {
  throw new Error("Uso: node medir-partes.mjs BASE JS RAPIER AMBOS [--retomar medidas.jsonl]");
}
const pastas = { base, js, rapier, ambos };
const hash = (pasta, arquivo) => createHash("sha256").update(readFileSync(resolve(pasta, arquivo))).digest("hex");
const versoes = Object.fromEntries(Object.entries(pastas).map(([nome, pasta]) => [nome, {
  fisica: hash(pasta, "fisica.js"),
  rapier: hash(pasta, "rapier2d-compat-0.14.0.es.js"),
}]));
const { base: original, js: soJs, rapier: soRapier, ambos: juntos } = versoes;
if (original.fisica !== soRapier.fisica || original.rapier !== soJs.rapier ||
    soJs.fisica !== juntos.fisica || soRapier.rapier !== juntos.rapier ||
    original.fisica === soJs.fisica || original.rapier === soRapier.rapier) {
  throw new Error("As versões precisam formar a matriz base, só JS, só Rapier e ambas as mudanças.");
}
const cpu = 20;
const rodadas = 5;
const bancada = fileURLToPath(new URL("../bench.mjs", import.meta.url));
// As quatro primeiras rodadas equilibram a ordem de execução. A quinta varia por caso.
const ordens = [
  ["base", "js", "ambos", "rapier"],
  ["js", "rapier", "base", "ambos"],
  ["rapier", "ambos", "js", "base"],
  ["ambos", "base", "rapier", "js"],
];

const meta = JSON.stringify({ host: hostname(), node: process.version, cpu, rodadas, semente: SEMENTE, versoes });
const anteriores = [];
if (recibo) {
  const [cabecalho, ...linhas] = readFileSync(recibo, "utf8").trimEnd().split("\n");
  if (cabecalho !== meta) throw new Error("O recibo anterior usa outra máquina, Node ou versões.");
  anteriores.push(...linhas.map((linha) => JSON.parse(linha)));
  if (anteriores.length > 8 * rodadas) throw new Error("O recibo tem mais rodadas do que a matriz.");
} else console.log(meta);

let caso = 0;
for (const [pista, segundos] of [["funil-com-pinos", 30], ["funis", 30], ["cima4", 12], ["cima1", 12]]) {
  for (const n of [1000, 200]) {
    let assinatura;
    for (let i = 0; i < rodadas; i++) {
      const ordem = ordens[(i + caso) % ordens.length];
      const anterior = anteriores[caso * rodadas + i];
      if (anterior) {
        assinatura ??= anterior.medidas.base.assinatura;
        if (anterior.pista !== pista || anterior.n !== n || anterior.segundos !== segundos ||
            anterior.rodada !== i + 1 || anterior.ordem.join() !== ordem.join() ||
            !ordem.every((nome) => anterior.medidas[nome]?.assinatura === assinatura)) {
          throw new Error(`Rodada anterior incompatível: ${pista}/${n}, rodada ${i + 1}`);
        }
        continue;
      }
      const medidas = {};
      for (const nome of ordem) {
        const carga = loadavg();
        const inicio = new Date().toISOString();
        const filho = spawnSync("taskset", ["-c", String(cpu), process.execPath, bancada, resolve(pastas[nome]), pista, String(n), String(segundos)], { encoding: "utf8" });
        if (filho.error) throw filho.error;
        if (filho.status !== 0) throw new Error(`${nome} ${pista}/${n}: ${filho.signal ?? filho.status}\n${filho.stderr}`);
        const r = JSON.parse(filho.stdout);
        assinatura ??= r.assinatura;
        if (r.pista !== pista || r.bolinhas !== n || r.passos !== segundos * 60 ||
            !/^[0-9a-f]{8}$/.test(assinatura) || r.assinatura !== assinatura ||
            ["ms_passo_med", "p95", "p99", "max", "acima_16ms"].some((campo) => !Number.isFinite(r[campo]))) {
          throw new Error(`Resultado incompatível para ${nome} ${pista}/${n}: ${filho.stdout}`);
        }
        medidas[nome] = { inicio, carga, ...r };
      }
      console.log(JSON.stringify({ pista, n, segundos, rodada: i + 1, ordem, medidas }));
      console.error(`${pista}/${n}, rodada ${i + 1}/${rodadas}, assinatura ${assinatura}`);
    }
    caso++;
  }
}
