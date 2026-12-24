// P158: roda uma lista de unidades, até 4 processos, retoma de onde parou e para de lançar em 100 s (encerra o que sobrar em 170 s).
// uso: node bancada/p158/correr.mjs <lista.json> <saida.jsonl> [vagas=4]     lista: [{ nome, args: [...], peso? }]  (peso 2: a unidade abre 2 processos)
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import os from "node:os";
const [lista, saida, V = "4"] = process.argv.slice(2), us = JSON.parse(readFileSync(lista, "utf8")), vagas = Math.min(4, +V);
const ler = () => existsSync(saida) ? readFileSync(saida, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
const ja = new Set(ler().map((x) => x.nome)), fila = us.filter((u) => !ja.has(u.nome)), t0 = Date.now(), vivos = new Set(); let uso = 0;
await new Promise((ok) => {
  const mais = () => {
    while (fila.length && Date.now() - t0 < 100000 && uso + (fila[0].peso || 1) <= vagas) {
      const u = fila.shift(), peso = u.peso || 1, t = Date.now(); uso += peso;
      const f = spawn("nice", ["-n", "15", process.execPath, ...u.args], { detached: true }); let o = "", e = ""; vivos.add(f);
      f.stdout.on("data", (d) => o += d); f.stderr.on("data", (d) => e += d);
      f.on("close", (codigo, sinal) => { vivos.delete(f); uso -= peso;
        if (!sinal && codigo !== null && !f.cortado) appendFileSync(saida, JSON.stringify({ nome: u.nome, codigo, segundos: +((Date.now() - t) / 1000).toFixed(1), hora: new Date().toISOString(), load1: +os.loadavg()[0].toFixed(1), texto: o.trim(), erro: e.trim().slice(-800) || undefined }) + "\n");
        else console.log("CORTADA " + u.nome);
        mais(); });
    }
    if (!vivos.size) ok();
  };
  setTimeout(() => { for (const f of vivos) { f.cortado = true; try { process.kill(-f.pid); } catch { /* já saiu */ } } }, 170000).unref();
  mais();
});
const l = ler(), falta = us.filter((u) => !l.some((x) => x.nome === u.nome)).length, ruins = l.filter((x) => x.codigo !== 0);
console.log(`${saida.split("/").pop()}: ${l.length} de ${us.length}; código 0 em ${l.length - ruins.length}; outro em ${ruins.length}; maior ${Math.max(0, ...l.map((x) => x.segundos))} s; ${falta ? "FALTAM " + falta : "COMPLETO"}`);
for (const x of ruins.slice(0, 5)) console.log("  ", x.nome, x.codigo, (x.texto || x.erro || "").slice(-300));
process.exit(falta ? 3 : 0);
