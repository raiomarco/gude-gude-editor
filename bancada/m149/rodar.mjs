// Roda uma lista de processos do Node, até 4 por vez, em prioridade abaixo do normal; para se um jogo da Steam abrir. Grava a saída e a carga (CPU do PC inteiro, a cada 1 s).
// uso: node rodar.mjs <memoria|geometria|girar> <saida.jsonl>
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { listas } from "./listas.mjs";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [qual, saida] = process.argv.slice(2), fila = listas[qual](), total = fila.length, inicio = new Date(), aqui = import.meta.dirname, vivos = new Set();
const jogo = () => { try { return !/0x0\s*$/m.test(execFileSync("reg", ["query", "HKCU\\Software\\Valve\\Steam", "/v", "RunningAppID"], { encoding: "utf8", windowsHide: true })); } catch { return false; } };
const cpus = () => os.cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); return [a[0] + t, a[1] + c.times.idle]; }, [0, 0]);
let antes = cpus(), parou = null, erros = 0; const carga = []; rmSync(saida, { force: true });
const antesDeTudo = await new Promise((ok) => setTimeout(() => { const d = cpus(); ok(+(100 * (1 - (d[1] - antes[1]) / (d[0] - antes[0]))).toFixed(1)); antes = d; }, 2000));
const relogio = setInterval(() => { const d = cpus(); carga.push(+(100 * (1 - (d[1] - antes[1]) / (d[0] - antes[0]))).toFixed(1)); antes = d; if (carga.length % 5 === 0 && jogo()) { parou = "jogo aberto"; for (const p of vivos) p.kill(); } }, 1000);
if (jogo()) parou = "jogo aberto";
const trabalhador = async () => { while (fila.length && !parou) { const args = fila.shift(); await new Promise((ok) => {
  const p = spawn(process.execPath, args.map((a, i) => (/\.mjs$/.test(a) ? path.join(aqui, a) : String(a))), { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }); vivos.add(p); try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  let s = "", e = ""; p.stdout.on("data", (x) => (s += x)); p.stderr.on("data", (x) => (e += x));
  p.on("close", (c) => { vivos.delete(p); if (c === 0) appendFileSync(saida, s); else { erros++; console.error(args.join(" "), "código", c, e.slice(-600)); } ok(); }); }); } };
await Promise.all([0, 1, 2, 3].map(trabalhador)); clearInterval(relogio);
const o = [...carga].sort((a, b) => a - b), r = { qual, inicio: inicio.toISOString(), segundos: +((Date.now() - inicio) / 1000).toFixed(1), processos: total, erros, parou, cpuAntesPct: antesDeTudo, cpuDurantePct: { mediana: o[o.length >> 1], maxima: o.at(-1) }, ramLivreGB: +(os.freemem() / 2 ** 30).toFixed(1), node: process.version, cpu: os.cpus()[0].model.trim() };
writeFileSync(saida.replace(/\.jsonl$/, ".carga.json"), JSON.stringify(r, null, 1) + "\n"); console.log(JSON.stringify(r)); process.exit(erros || parou ? 1 : 0);
