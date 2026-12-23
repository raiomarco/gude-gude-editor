// Roda as unidades da prova, 4 processos por vez, abaixo do normal. uso: node fila-node.mjs <prova|controle|editor|fumaca> <HH:MM limite>
// Uma linha por unidade em dados/<modo>.jsonl; erros em dados/<modo>.err. Para na hora limite ou se um jogo abrir, encerrando só os próprios filhos.
import { spawn, execFile } from "node:child_process";
import { appendFileSync, mkdirSync, rmSync } from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [modo, limite] = process.argv.slice(2), aqui = (x) => fileURLToPath(new URL(x, import.meta.url)), [h, m] = limite.split(":").map(Number);
const fim = new Date(); fim.setHours(h, m, 0, 0); if (fim < new Date()) throw new Error("o limite já passou");
const pequenas = ["cima1", "cima2", "cima3", "canhoes-4", "canhoes-8", "canhoes-16", "apocalipse", "botao-e-porta", "bumper-e-caixa", "canhoes-cruzados", "funil-com-pinos", "pecas-v25", "portal-e-encontro"], grandes = ["tudo-caro", "cima4", "canhoes-198"];
const jun = (arv, p, sem, n) => ({ nome: `${arv} ${p} ${sem}`, args: [aqui("juncao.mjs"), arv, p, String(sem), String(n), "75"] }), us = [];
if (modo === "fumaca") for (const p of ["cima1", "tudo-caro"]) us.push(jun("JI", p, 99, 10));
if (modo === "prova") { for (let sem = 1; sem <= 6; sem++) for (const p of grandes) us.push(jun("JI", p, sem, 100)); for (const p of pequenas) us.push(jun("JI", p, 1, 200)); }
if (modo === "controle") for (const e of ["E1", "E2", "E3"]) for (const p of [...grandes, "cima1", "pecas-v25"]) us.push(jun(e, p, 1, 20));
if (modo === "editor") for (let sem = 1; sem <= 4; sem++) for (const p of [...grandes, "cima1,cima2,cima3", "botao-e-porta,portal-e-encontro,pecas-v25,apocalipse"]) us.push({ nome: `editor ${p} ${sem}`, args: [aqui("editor-node.mjs"), aqui("arvores/V"), aqui("arvores/J"), String(sem), "--passos", "25", "--pistas", p] });
mkdirSync(aqui("dados"), { recursive: true }); const saida = aqui(`dados/${modo}.jsonl`), erros = aqui(`dados/${modo}.err`); rmSync(saida, { force: true }); rmSync(erros, { force: true });
const vivos = new Set(); let parar = null, falhas = 0;
const parada = (por) => { if (parar) return; parar = por; for (const f of vivos) f.kill(); };
const jogo = setInterval(() => { if (new Date() >= fim) return parada("limite"); execFile("tasklist", ["/FI", "IMAGENAME eq RobloxPlayerBeta.exe", "/FO", "CSV", "/NH"], { windowsHide: true }, (_, o = "") => { for (const l of o.split("\n")) { const k = /"([\d.,]+) K"/.exec(l); if (k && Number(k[1].replace(/\D/g, "")) > 500 * 1024) parada("jogo aberto"); } }); }, 5000);
const roda = (u) => new Promise((ok) => { const f = spawn(process.execPath, u.args, { windowsHide: true }); let o = "", e = ""; vivos.add(f); f.stdout.on("data", (d) => o += d); f.stderr.on("data", (d) => e += d);
  f.on("close", (c) => { vivos.delete(f); if (parar) return ok(); if (o.trim()) appendFileSync(saida, o.trim() + "\n"); if (c || !o.trim()) { falhas++; appendFileSync(erros, `${u.nome}: código ${c}\n${e.slice(-1500)}\n`); } const r = o.trim() ? JSON.parse(o.trim().split("\n").at(-1)) : {}; console.log(`${new Date().toTimeString().slice(0, 8)} ${u.nome}: ${r.edicoes ?? r.estados} edições/estados, ${r.diferentes} diferentes, código ${c}, ${r.segundos ?? ""}s`); ok(); }); });
const t0 = Date.now(); await Promise.all([0, 1, 2, 3].map(async () => { while (us.length && !parar) await roda(us.shift()); })); clearInterval(jogo);
console.log(`${parar ? "PAROU: " + parar : "FIM"}; ${falhas} unidades com código de erro; ${us.length} não rodaram; ${Math.round((Date.now() - t0) / 1000)} s`);
