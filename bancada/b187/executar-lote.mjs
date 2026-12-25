// B187 — Orquestrador de lotes (até 5 processos em paralelo, BelowNormal, timeout por filho).
// uso: node bancada/b187/executar-lote.mjs <lote: grade-worker | arena-leve | arena-1000-a | arena-1000-b>
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TMP } from "./preparar.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const aqui = path.dirname(fileURLToPath(import.meta.url));
const dadosDir = path.join(aqui, "dados");
const workerTmp = path.join(TMP, "saidas-worker");
mkdirSync(dadosDir, { recursive: true });
mkdirSync(workerTmp, { recursive: true });

const MAX_PARALELO = 5;
const TIMEOUT_MS = 240_000;

function rodarUm(item) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(process.execPath, item.args, {
      cwd: path.resolve(aqui, "../.."),
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let out = "", err = "", timedOut = false;
    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, item.timeout || TIMEOUT_MS);
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      const seg = ((Date.now() - t0) / 1000).toFixed(1);
      const status = timedOut ? "TIMEOUT" : code === 0 ? "OK" : `ERR(${code ?? signal})`;
      console.log(`[${status}] ${item.nome} (${seg}s)`);
      if (out.trim()) console.log("  stdout:", out.trim().slice(0, 300));
      if (err.trim()) console.log("  stderr:", err.trim().slice(0, 500));
      resolve({ nome: item.nome, ok: !timedOut && code === 0, code, timedOut, seg });
    });
  });
}

async function rodarFila(itens) {
  const resultados = [];
  let idx = 0;
  async function worker() {
    while (idx < itens.length) {
      const i = idx++;
      resultados[i] = await rodarUm(itens[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(MAX_PARALELO, itens.length) }, worker));
  const falhas = resultados.filter((r) => !r.ok);
  if (falhas.length) {
    console.error("FALHAS NO LOTE:", falhas.map((f) => f.nome).join(", "));
    process.exitCode = 1;
  }
  return resultados;
}

const lote = process.argv[2];
if (lote === "grade-worker") {
  // 1 processo de grade-adiada + 4 primeiros processos de Worker (5 simultâneos), depois o 5º de Worker
  await rodarFila([
    { nome: "grade-adiada", args: [path.join(aqui, "grade-adiada.mjs"), "--saida", path.join(dadosDir, "grade-adiada.jsonl")] },
    { nome: "worker-V-0", args: [path.join(aqui, "worker-caso.mjs"), path.join(TMP, "W-V"), "0", path.join(workerTmp, "W-V-0.json")] },
    { nome: "worker-N-0", args: [path.join(aqui, "worker-caso.mjs"), path.join(TMP, "W-N"), "0", path.join(workerTmp, "W-N-0.json")] },
    { nome: "worker-N-1", args: [path.join(aqui, "worker-caso.mjs"), path.join(TMP, "W-N"), "1", path.join(workerTmp, "W-N-1.json")] },
    { nome: "worker-N-sem-bv-1", args: [path.join(aqui, "worker-caso.mjs"), path.join(TMP, "W-N-sem-bv"), "1", path.join(workerTmp, "W-N-sem-bv-1.json")] },
    { nome: "worker-N-ctrl-1", args: [path.join(aqui, "worker-caso.mjs"), path.join(TMP, "W-N-ctrl-transicao"), "1", path.join(workerTmp, "W-N-ctrl-transicao-1.json")] },
  ]);
  if (!process.exitCode) {
    await rodarUm({
      nome: "worker-comparar",
      args: [path.join(aqui, "worker-comparar.mjs"), workerTmp, path.join(dadosDir, "worker-batalha.jsonl")],
    });
  }
} else if (lote === "arena-leve") {
  // 8 pistas x (30 e 200 bolinhas) x 1.200 passos + vetor-guardado + controles + reuso (5 processos em paralelo)
  const g1 = "cima3,cima4,roletas,canhoes-16";
  const g2 = "tudo-caro,portal-e-encontro,bumper-e-caixa,apocalipse";
  await rodarFila([
    { nome: "arena-30-200-g1", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", g1, "--quantas", "30,200", "--passos", "1200", "--saida", path.join(dadosDir, "arena-30-200-g1.jsonl")] },
    { nome: "arena-30-200-g2", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", g2, "--quantas", "30,200", "--passos", "1200", "--saida", path.join(dadosDir, "arena-30-200-g2.jsonl")] },
    { nome: "arena-vetor", args: [path.join(aqui, "arena.mjs"), "--modo", "vetor", "--pistas", `${g1},${g2}`, "--quantas", "30,200", "--passos", "1200", "--saida", path.join(dadosDir, "arena-vetor.jsonl")] },
    { nome: "arena-controles", args: [path.join(aqui, "arena.mjs"), "--modo", "controles", "--pistas", `${g1},${g2}`, "--quantas", "30,200", "--passos", "1200", "--saida", path.join(dadosDir, "arena-controles.jsonl")] },
    { nome: "arena-reuso", args: [path.join(aqui, "arena.mjs"), "--modo", "reuso", "--pistas", `${g1},${g2}`, "--saida", path.join(dadosDir, "arena-reuso.jsonl")] },
  ]);
} else if (lote === "arena-1000-a") {
  // 4 pistas pesadas com 1.000 bolinhas x 1.200 passos (1 processo por pista, 4 em paralelo)
  await rodarFila([
    { nome: "arena-1000-cima3", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "cima3", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-cima3.jsonl")] },
    { nome: "arena-1000-cima4", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "cima4", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-cima4.jsonl")] },
    { nome: "arena-1000-roletas", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "roletas", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-roletas.jsonl")] },
    { nome: "arena-1000-canhoes16", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "canhoes-16", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-canhoes-16.jsonl")] },
  ]);
} else if (lote === "arena-1000-b") {
  // Outras 4 pistas com 1.000 bolinhas x 1.200 passos + 1 vetor-guardado com 1.000 bolinhas (5 em paralelo)
  await rodarFila([
    { nome: "arena-1000-tudo-caro", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "tudo-caro", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-tudo-caro.jsonl")] },
    { nome: "arena-1000-portal", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "portal-e-encontro", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-portal-e-encontro.jsonl")] },
    { nome: "arena-1000-bumper", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "bumper-e-caixa", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-bumper-e-caixa.jsonl")] },
    { nome: "arena-1000-apocalipse", args: [path.join(aqui, "arena.mjs"), "--modo", "principal", "--pistas", "apocalipse", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-apocalipse.jsonl")] },
    { nome: "arena-1000-vetor", args: [path.join(aqui, "arena.mjs"), "--modo", "vetor", "--pistas", "cima3,roletas", "--quantas", "1000", "--passos", "1200", "--saida", path.join(dadosDir, "arena-1000-vetor.jsonl")] },
  ]);
} else {
  console.error("Uso: node bancada/b187/executar-lote.mjs <grade-worker|arena-leve|arena-1000-a|arena-1000-b>");
  process.exit(1);
}
