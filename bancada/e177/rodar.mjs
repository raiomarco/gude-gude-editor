// Executor paralelo em Node para a E177.
// - Prioridade BelowNormal (herdada pelos filhos)
// - Teto estrito de 4 processos simultâneos
// - Cada processo grava no seu próprio arquivo (log/json/contas)
// - Para antes da janela de silêncio do arc (05h40 Brasília)
// uso: node rodar.mjs <T> <controles|celulas|fisica|ciclos>
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync as ler, writeFileSync as gravar } from "node:fs";
import os from "node:os";
import path from "node:path";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const [T, lote] = process.argv.slice(2);
const N = process.execPath;
const MAX_PROCS = 4;

const casos = ler(`${T}/casos.txt`, "utf8").trim().split(/\r?\n/).filter(Boolean);
const pistas = ler(`${T}/scripts/pistas.txt`, "utf8").trim().split(/\s+/).filter(Boolean);
const longas = ["diagonal-602", "diagonal-200", "diagonal", "tudo-caro", "cima4", "longa"];
const pistasOrd = [...longas, ...pistas.filter((p) => !longas.includes(p))];
const casosParte1 = casos.filter((_, i) => i % 3 === 0); // 19 casos

const tarefas = [];
const limparDe = (modo) => (modo === "cheia" ? "" : modo === "nunca" ? "tudo" : "isolamento");

function addFisica(cand, modo, sem, lista, esperado = "IGUAL") {
  const dir = `${T}/saida/fisica-${cand}-${modo}-${sem}`;
  mkdirSync(dir, { recursive: true });
  for (const c of lista) {
    const base = c.replace(/\.json$/, "");
    const outFile = `${dir}/${base}.log`;
    const contasFile = `${dir}/${base}.contas`;
    tarefas.push({
      grupo: `fisica:${cand}:${modo}:${sem}`,
      id: `${cand}/${modo}/${sem}/${base}`,
      esperado,
      outFile,
      contasFile,
      cwd: `${T}/ref`,
      args: ["--no-warnings", "bancada/conferir.mjs", "comparar", `${T}/W-${cand}`, `${T}/casos/${c}`],
      env: { F143_MODO: modo, F143_SEMENTE: String(sem), F143_SEM_CELULAS: limparDe(modo), F143_CONTAS: contasFile },
      tipo: "fisica",
    });
  }
}

function addCiclos(cand, modo, sem, lista, esperado = "IGUAL") {
  const dir = `${T}/saida/ciclos-${cand}-${modo}-${sem}`;
  mkdirSync(dir, { recursive: true });
  for (const p of lista) {
    const outFile = `${dir}/${p}.json`;
    tarefas.push({
      grupo: `ciclos:${cand}:${modo}:${sem}`,
      id: `${cand}/${modo}/${sem}/${p}`,
      esperado,
      outFile,
      cwd: T,
      args: ["--no-warnings", `${T}/scripts/ciclos.mjs`, `${T}/ref`, `${T}/V`, `${T}/${cand}`, p, String(sem), modo],
      env: {},
      tipo: "ciclos",
    });
  }
}

function addCelulas(cand, lista, esperado = "IGUAL") {
  const dir = `${T}/saida/celulas-${cand}`;
  mkdirSync(dir, { recursive: true });
  for (const p of lista) {
    const outFile = `${dir}/${p}.json`;
    tarefas.push({
      grupo: `celulas:${cand}`,
      id: `${cand}/${p}`,
      esperado,
      outFile,
      cwd: T,
      args: ["--no-warnings", `${T}/scripts/celulas.mjs`, T, cand, p],
      env: {},
      tipo: "celulas",
    });
  }
}

const subPistas = ["cima1", "cima3", "canhoes-cruzados", "tudo-caro"];

if (lote === "controles") {
  for (const m of ["m-zona", "m-piso", "m-vizinha", "m-preencher", "m-linha"]) addCelulas(m, ["cima1"], "DIFERENTE");
  addFisica("m-preencher", "cheia", 1, casosParte1, "DIFERENTE");
  addFisica("m-preencher", "sorteio", 41, casosParte1, "DIFERENTE");
  for (const m of ["m-zona", "m-piso", "m-vizinha"]) addFisica(m, "nunca", 1, casosParte1, "DIFERENTE");
  addFisica("m-zona", "sorteio", 41, casosParte1, "DIFERENTE");
  addCiclos("m-preencher", "cheia", 1, subPistas, "DIFERENTE");
  addCiclos("m-preencher", "sorteio", 1, subPistas, "DIFERENTE");
  addCiclos("m-zona", "nunca", 1, subPistas, "DIFERENTE");
  addCiclos("m-zona", "sorteio", 1, subPistas, "DIFERENTE");
} else if (lote === "celulas") {
  addCelulas("M", pistasOrd, "IGUAL");
} else if (lote === "fisica") {
  addFisica("M", "cheia", 1, casos, "IGUAL");
  addFisica("M", "sorteio", 41, casos, "IGUAL");
  addFisica("M", "nunca", 1, casos, "IGUAL");
} else if (lote === "ciclos") {
  addCiclos("M", "cheia", 1, pistasOrd, "IGUAL");
  addCiclos("M", "sorteio", 1, pistasOrd, "IGUAL");
  addCiclos("M", "nunca", 1, pistasOrd, "IGUAL");
} else {
  throw new Error("lote desconhecido: " + lote);
}

function pertoDoSilencio() {
  const d = new Date();
  const hhmm = d.getHours() * 100 + d.getMinutes();
  return hhmm >= 538 && hhmm < 815;
}

function lerStatus(t) {
  if (!existsSync(t.outFile)) return { status: "AUSENTE" };
  const txt = ler(t.outFile, "utf8");
  if (t.tipo === "fisica") {
    const linha = txt.split(/\r?\n/).find((x) => /^(IGUAL|DIFERENTE)/.test(x));
    const contas = existsSync(t.contasFile) ? JSON.parse(ler(t.contasFile, "utf8")) : null;
    if (!linha) return { status: "ERRO", contas, linha: txt.trim().slice(0, 200) };
    return { status: linha.startsWith("IGUAL") ? "IGUAL" : "DIFERENTE", contas, linha };
  }
  const ultima = txt.trim().split(/\r?\n/).filter(Boolean).at(-1);
  try {
    const o = JSON.parse(ultima);
    return { status: o.resultado || "ERRO", dados: o };
  } catch {
    return { status: "ERRO", linha: txt.trim().slice(0, 200) };
  }
}

let idx = 0, ativos = 0, abortado = false;
const tInicio = Date.now();

await new Promise((resolve) => {
  function lancar() {
    while (ativos < MAX_PROCS && idx < tarefas.length && !abortado) {
      if (pertoDoSilencio()) { abortado = true; break; }
      const t = tarefas[idx++];
      ativos++;
      const chunks = [];
      const child = spawn(N, t.args, {
        cwd: t.cwd,
        env: { ...process.env, ...t.env },
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
      });
      child.stdout.on("data", (d) => chunks.push(d));
      child.stderr.on("data", (d) => chunks.push(d));
      child.on("close", (code) => {
        gravar(t.outFile, Buffer.concat(chunks));
        t.exitCode = code;
        ativos--;
        lancar();
      });
    }
    if (ativos === 0 && (idx >= tarefas.length || abortado)) resolve();
  }
  lancar();
});

// Resumo por grupo
const porGrupo = new Map();
for (const t of tarefas) {
  const g = porGrupo.get(t.grupo) ?? { grupo: t.grupo, esperado: t.esperado, total: 0, iguais: 0, diferentes: 0, erros: 0, ausentes: 0, contas: {} };
  g.total++;
  const r = lerStatus(t);
  if (r.status === "IGUAL") g.iguais++;
  else if (r.status === "DIFERENTE") g.diferentes++;
  else if (r.status === "AUSENTE") g.ausentes++;
  else g.erros++;
  const somaDe = r.contas || r.dados;
  if (somaDe) for (const [k, v] of Object.entries(somaDe)) if (typeof v === "number" && k !== "semente") g.contas[k] = (g.contas[k] || 0) + v;
  porGrupo.set(t.grupo, g);
}

let falhou = abortado;
const resumo = [];
for (const g of porGrupo.values()) {
  let ok = false;
  if (g.esperado === "IGUAL") {
    const confirmadas = g.contas.confirmadas || 0;
    const precisaConfirmar = g.grupo.includes(":nunca:") && (g.grupo.startsWith("fisica:") || g.grupo.startsWith("ciclos:"));
    ok = g.iguais === g.total && g.diferentes === 0 && g.erros === 0 && g.ausentes === 0 && (!precisaConfirmar || confirmadas > 0);
  } else {
    ok = g.diferentes >= 1 && g.erros === 0 && g.ausentes === 0;
  }
  if (!ok) falhou = true;
  resumo.push({ ...g, ok });
}

const saidaResumo = { lote, abortado, duracaoSeg: +((Date.now() - tInicio) / 1000).toFixed(1), totalTarefas: tarefas.length, ok: !falhou, grupos: resumo };
gravar(`${T}/saida/resumo-${lote}.json`, JSON.stringify(saidaResumo, null, 2));
console.log(JSON.stringify(saidaResumo, null, 2));
process.exitCode = falhou ? 1 : 0;
