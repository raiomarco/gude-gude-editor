// Mede A e B em processos novos e no mesmo núcleo Linux.
import { spawnSync } from "node:child_process";
import { loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { PISTAS_PADRAO } from "./pista.mjs";

const [repoA, repoB, cpu, pistas = PISTAS_PADRAO, bolinhas = "200,1000", segundos = "60", repeticoes = "5", ...extras] = process.argv.slice(2);
const inteiro = (s, minimo, maximo = Number.MAX_SAFE_INTEGER) =>
  /^\d+$/.test(s) && Number(s) >= minimo && Number(s) <= maximo;
const ids = pistas.split(",");
const quantidades = bolinhas.split(",");
if (!repoA || !repoB || !inteiro(cpu, 0) || !inteiro(repeticoes, 1) || !inteiro(segundos, 1) ||
    ids.some((id) => !/^[a-z0-9-]+$/.test(id)) || quantidades.some((n) => !inteiro(n, 1, 1000)) || extras.length) {
  console.error("Uso: node bancada/ab.mjs <repo-A> <repo-B> <cpu> [pistas] [bolinhas] [segundos] [repetições]");
  process.exit(2);
}

const bancada = fileURLToPath(new URL("bench.mjs", import.meta.url));
const medidas = [
  ["ms_passo_med", "Média (ms)"],
  ["p95", "p95 (ms)"],
  ["p99", "p99 (ms)"],
  ["max", "Máximo (ms)"],
  ["acima_16ms", "Passos > 16,7 ms"],
];

function medir(repo, pista, n) {
  const filho = spawnSync("taskset", ["-c", cpu, process.execPath, bancada, path.resolve(repo), pista, n, segundos],
    { encoding: "utf8" });
  if (filho.error) throw filho.error;
  if (filho.status !== 0) {
    throw new Error(`${repo} ${pista}/${n}: bancada saiu com ${filho.signal ?? filho.status}\n${filho.stderr.trim()}`);
  }
  const resultado = JSON.parse(filho.stdout);
  if (resultado.pista !== pista || resultado.bolinhas !== Number(n) || resultado.passos !== Number(segundos) * 60 ||
      !/^[0-9a-f]{8}$/.test(resultado.assinatura) || medidas.some(([chave]) => !Number.isFinite(resultado[chave]))) {
    throw new Error(`${repo} ${pista}/${n}: resultado inválido\n${filho.stdout}`);
  }
  return resultado;
}

function faixa(valores, casas, unidade = "") {
  const s = [...valores].sort((a, b) => a - b), meio = Math.floor(s.length / 2);
  const mediana = s.length % 2 ? s[meio] : (s[meio - 1] + s[meio]) / 2;
  const fmt = (x) => x.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas }) + unidade;
  return `${fmt(mediana)} [${fmt(s[0])}–${fmt(s.at(-1))}]`;
}

try {
  console.log(`CPU ${cpu}, Node ${process.version}, ${segundos} s, ${repeticoes} par(es) A/B por caso`);
  console.log(`A = ${path.resolve(repoA)}\nB = ${path.resolve(repoB)}`);
  console.log("Mediana [mín–máx]. Ganho positivo significa que B foi mais rápido.");
  for (const pista of ids) for (const n of quantidades) {
    const a = [], b = [], cargas = [];
    for (let i = 0; i < Number(repeticoes); i++) {
      const par = [], carga = [];
      for (const lado of i % 2 ? [1, 0] : [0, 1]) {
        carga[lado] = loadavg();
        par[lado] = medir(lado ? repoB : repoA, pista, n);
      }
      a.push(par[0]); b.push(par[1]); cargas.push(carga);
      const assinaturas = [a[0].assinatura, a[i].assinatura, b[i].assinatura];
      if (new Set(assinaturas).size !== 1) {
        throw new Error(`ASSINATURA DIFERENTE em ${pista}/${n}, par ${i + 1}: A inicial=${assinaturas[0]}, A=${assinaturas[1]}, B=${assinaturas[2]}`);
      }
    }
    console.log(`\n${pista}/${n} · assinatura ${a[0].assinatura}`);
    console.log(JSON.stringify({ pista, n: Number(n), a, b, cargas }));
    console.table(medidas.map(([chave, metrica]) => {
      const av = a.map((r) => r[chave]), bv = b.map((r) => r[chave]);
      const contagem = chave === "acima_16ms";
      return {
        Métrica: metrica,
        A: faixa(av, contagem ? 1 : 3),
        B: faixa(bv, contagem ? 1 : 3),
        "Ganho por par": contagem || av.includes(0) ? "—" : faixa(av.map((v, i) => 100 * (v - bv[i]) / v), 1, "%"),
      };
    }));
  }
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
