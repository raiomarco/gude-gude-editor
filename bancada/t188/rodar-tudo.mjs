// T188: executor da matriz de 60 rodadas (6 telas x 2 pistas x 5 grupos).
// Respeita no máximo 4 processos concorrentes via systemd-run (app-carga.slice, nice 15)
// e não inicia nova rodada enquanto load1 > 60.
// uso: node bancada/t188/rodar-tudo.mjs <pasta-jsonl> [--png <pasta-diff>] [--max 4] [--telas a,b] [--pistas a,b] [--grupos a,b] [--pular-prontos]
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { TELAS } from "./comum.mjs";

const { values: o, positionals: [pasta] } = parseArgs({
  allowPositionals: true,
  options: {
    png: { type: "string", default: "" },
    max: { type: "string", default: "4" },
    telas: { type: "string", default: Object.keys(TELAS).join(",") },
    pistas: { type: "string", default: "cima1,tudo-caro" },
    grupos: { type: "string", default: "g1,g2,g3,g4,g5" },
    "pular-prontos": { type: "boolean", default: false },
    timeout: { type: "string", default: "360" },
  },
});

if (!pasta) throw new Error("uso: node bancada/t188/rodar-tudo.mjs <pasta-jsonl> [--png <pasta-diff>]");
mkdirSync(pasta, { recursive: true });
if (o.png) mkdirSync(o.png, { recursive: true });

const maxProc = Math.min(4, Math.max(1, Number(o.max)));
const timeoutSec = Number(o.timeout);
const telas = o.telas.split(",").filter(Boolean);
const pistas = o.pistas.split(",").filter(Boolean);
const grupos = o.grupos.split(",").filter(Boolean);

const load1 = () => Number(readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

function jaPassou(arq) {
  if (!existsSync(arq)) return false;
  try {
    const linhas = readFileSync(arq, "utf8").trim().split("\n").filter(Boolean);
    const ult = JSON.parse(linhas.at(-1));
    return ult && ult.passou === true;
  } catch { return false; }
}

const fila = [];
for (const tela of telas) {
  for (const pista of pistas) {
    for (const grupo of grupos) {
      const arq = join(pasta, `${tela}-${pista}-${grupo}.jsonl`);
      if (o["pular-prontos"] && jaPassou(arq)) continue;
      fila.push({ tela, pista, grupo, arq });
    }
  }
}

console.log(`T188: ${fila.length} rodadas na fila (max=${maxProc}, load1=${load1()})`);

let ativas = 0;
let idx = 0;
let ok = 0;
let falhas = [];

async function rodarUm(item) {
  while (load1() > 60) {
    console.log(`[espera] load1=${load1()} > 60, aguardando 10s antes de ${item.tela}/${item.pista}/${item.grupo}`);
    await esperar(10000);
  }
  const args = [
    String(timeoutSec),
    "systemd-run", "--user", "--slice=app-carga.slice", "--scope", "-q", "nice", "-n", "15",
    "node", "bancada/t188/roteiro.mjs", item.grupo, item.arq,
    "--tela", item.tela, "--pista", item.pista,
  ];
  if (o.png) args.push("--png", o.png);
  return new Promise((resolve) => {
    const p = spawn("timeout", args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "";
    p.stdout.on("data", (d) => { out += d; });
    p.stderr.on("data", (d) => { err += d; });
    p.on("close", (code) => {
      const linha = out.trim().split("\n").at(-1) || "";
      if (code === 0) {
        ok++;
        console.log(`[OK ${ok}/${fila.length}] ${linha}`);
      } else {
        falhas.push({ ...item, code, linha, err: err.trim().slice(-400) });
        console.log(`[FALHA code=${code}] ${item.tela} ${item.pista} ${item.grupo}: ${linha || err.trim().slice(-240)}`);
      }
      resolve();
    });
  });
}

async function trabalhador() {
  while (idx < fila.length) {
    const item = fila[idx++];
    ativas++;
    try { await rodarUm(item); }
    finally { ativas--; }
  }
}

await Promise.all(Array.from({ length: Math.min(maxProc, fila.length) }, () => trabalhador()));
console.log(`FIM: ${ok}/${fila.length} passaram, ${falhas.length} falhas, load1=${load1()}`);
if (falhas.length) {
  console.log("FALHAS:", JSON.stringify(falhas, null, 2));
  process.exitCode = 1;
}
