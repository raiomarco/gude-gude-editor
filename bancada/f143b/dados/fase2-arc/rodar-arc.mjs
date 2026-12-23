// Executor dos lotes da fase 2 no arc. uso: node rodar.mjs <lote>
// Soma dos pesos em voo <= 4 processos. BelowNormal (os filhos herdam). Não lança nada com jogo da Steam aberto.
// Uma linha JSON por comando em saida/<lote>.jsonl; repetir o lote pula o que já terminou como esperado.
import { spawn, execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import os from "node:os";
const G = "C:/Users/mbenl/gude-fase2", T = `${G}/t-f143b`, A = `${G}/t-f146`, BASH = "C:/Program Files/Git/bin/bash.exe", N = process.execPath;
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const js = [], lote = process.argv[2];
const por = (nome, peso, espera, cwd, cmd, args, env = {}) => js.push({ nome, peso, espera, cwd, cmd, args, env });
const cel = (v, ps, e = 0) => por(`celulas ${v} ${ps.slice(0, 40)}`, 1, e, T, N, ["--no-warnings", "celulas.mjs", T, v, ps]);
const fis = (v, m, s, i, e = 0) => por(`fisica ${v} ${m} ${s} ${i}/3`, 2, e, T, BASH, ["fisica.sh", v, m, String(s), `${i}/3`, "2"]);
const cic = (v, m, s, i, e = 0, env = {}, n = 4) => por(`ciclos ${v} ${m} ${s} ${i}/${n}`, 2, e, T, BASH, ["ciclos.sh", v, m, String(s), `${i}/${n}`, "2"], env);
const f147 = (nome, args, peso = 1, e = 0) => por(nome, peso, e, `${G}/f147`, N, args);
const f146 = (nome, args, peso = 2, e = 0) => por(nome, peso, e, `${G}/f146`, N, args);
const GR = ["vazia,cima1,cima2,cima3,canhoes-4,canhoes-8,canhoes-16,apocalipse,botao-e-porta,bumper-e-caixa,canhoes-cruzados,funil-com-pinos,pecas-v25,portal-e-encontro", "cima4,tudo-caro", "canhoes-198", "diagonal,funis", "longa,roletas", "diagonal-200,diagonal-602"];
if (lote === "f143b-controles") {
  for (const m of ["m-zona", "m-piso", "m-vizinha", "m-linha"]) cel(m, "cima1", 1);
  for (const m of ["m-zona", "m-piso", "m-vizinha"]) fis(m, "nunca", 1, 1, 1);
  cic("m-zona", "nunca", 1, 1, 1, { PISTAS: "cima1 cima3 canhoes-cruzados tudo-caro" }, 1);
} else if (lote === "f143b") {
  for (const v of ["D", "E"]) for (const p of ["diagonal-602", "diagonal-200,diagonal", "tudo-caro,cima4,longa", "cima1,cima2,cima3,canhoes-16,canhoes-198,canhoes-4,canhoes-8,funis,roletas,apocalipse,botao-e-porta,bumper-e-caixa,canhoes-cruzados,funil-com-pinos,pecas-v25,portal-e-encontro"]) cel(v, p);
  for (const [v, m, s] of [["D", "nunca", 1], ["D", "cheia", 1], ["D", "sorteio", 41], ["D", "sorteio", 42], ["E", "cheia", 1], ["E", "sorteio", 41]]) for (const i of [1, 2, 3]) fis(v, m, s, i);
  for (const [v, m, s] of [["D", "nunca", 1], ["D", "sorteio", 1], ["D", "sorteio", 2], ["E", "sorteio", 1]]) for (const i of [1, 2, 3, 4]) cic(v, m, s, i);
} else if (lote === "f147-curtos") {
  for (const a of ["C2", "R"]) for (const p of ["tudo-caro", "cima4", "canhoes-198"]) f147(`memoria ${a} ${p}`, ["--expose-gc", "bancada/f147/memoria.mjs", a, p]);
  for (const a of ["C2", "C1", "J"]) f147(`dirigidos ${a}`, ["bancada/f147/dirigidos.mjs", a]);
} else if (/^f147-(controle|prova|juncao|c1|contagem|fisica|conferir)$/.test(lote)) f147(`fila ${lote.slice(5)}`, ["bancada/f147/fila.mjs", lote.slice(5)], 4);
else if (lote === "f146-controles") {
  for (const [m, p, q, v] of [["pura", "canhoes-8,canhoes-16", "canhao", 20], ["sem-dois-dedos", "cima1,cima2", "turbo_solto,reta", 20], ["sem-fim", "cima1", "reta", 1], ["sem-primeiro", "cima1,cima2", "reta,curva", 10], ["giro-acumula", "cima1", "reta,curva", 5]]) f146(`mutante ${m}`, ["bancada/f146/prova.mjs", `${A}/base`, `${A}/${m}`, "1464", "--pistas", p, "--pecas", q, "--voltas", String(v)], 2, 1);
} else if (lote === "f146") {
  for (const [a, b, s, x] of [["base", "cand", "1461", ["--imagem"]], ["reuso", "reuso-cand", "1462", []], ["grade", "grade-cand", "1463", []]]) GR.forEach((g, i) => f146(`prova ${b} G${i + 1}`, ["bancada/f146/prova.mjs", `${A}/${a}`, `${A}/${b}`, s, ...x, "--pistas", g]));
  f146("solto", ["bancada/f146/prova.mjs", `${A}/base`, `${A}/cand`, "1465", "--solto", "--pistas", "cima4,tudo-caro,canhoes-8"]);
} else if (lote === "f146-fisica") for (const r of ["", "-extra", "-estresse", "-queda", "-botao-e-porta", "-v295", "-v296", "-v297"]) f146(`conferir${r || " base"}`, ["bancada/conferir.mjs", "comparar", `${A}/cand`, `bancada/referencia-d0b95ec${r}.json`], 1);
else { console.error("lote desconhecido"); process.exit(2); }
mkdirSync(`${G}/saida`, { recursive: true });
const arq = `${G}/saida/${lote}.jsonl`, feitos = new Set(existsSync(arq) ? readFileSync(arq, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((x) => x.ok).map((x) => x.nome) : []);
const jogo = () => { try { return Number(/0x([0-9a-f]+)/i.exec(execFileSync("reg", ["query", "HKCU\\Software\\Valve\\Steam", "/v", "RunningAppID"], { encoding: "utf8", windowsHide: true }))?.[1] ? parseInt(/0x([0-9a-f]+)/i.exec(execFileSync("reg", ["query", "HKCU\\Software\\Valve\\Steam", "/v", "RunningAppID"], { encoding: "utf8", windowsHide: true }))[1], 16) : 0); } catch { return 0; } };
// (k/n: so a parte k dos comandos, com 4/n processos; as n partes juntas somam 4)
const [parte, partes] = (process.argv[3] || "1/1").split("/").map(Number), VAGAS = Math.floor(4 / partes);
const fila = js.filter((j, i) => i % partes === parte - 1 && !feitos.has(j.nome)); let livres = VAGAS, ruins = 0, parar = false; const t0 = Date.now(), vivos = new Set();
await new Promise((fim) => {
  const andar = () => {
    if (jogo()) { console.log("JOGO ABERTO: nada novo é lançado"); setTimeout(andar, 30000); return; }
    while (!parar && fila.length && fila[0].peso <= livres) {
      const j = fila.shift(), t = Date.now(); livres -= j.peso; let o = "";
      const f = spawn(j.cmd, j.args, { cwd: j.cwd, windowsHide: true, env: { ...process.env, T, ...j.env } }); vivos.add(f);
      f.stdout.on("data", (d) => o += d); f.stderr.on("data", (d) => o += d);
      f.on("close", (codigo) => {
        vivos.delete(f); livres += j.peso;
        if (codigo === 3 && j.nome.startsWith("fila ")) { console.log(`${j.nome}: continua`); fila.unshift(j); return andar(); }
        const ok = codigo === j.espera; if (!ok) { ruins++; if (lote === "f143b" || lote === "f146") parar = true; }
        appendFileSync(arq, JSON.stringify({ nome: j.nome, codigo, esperado: j.espera, ok, segundos: +((Date.now() - t) / 1000).toFixed(1), hora: new Date().toISOString(), saida: o.trim().slice(-6000) }) + "\n");
        console.log(`${ok ? "ok  " : "RUIM"} ${j.nome} código ${codigo} ${((Date.now() - t) / 1000).toFixed(1)}s ${o.trim().split("\n").at(-1).slice(0, 260)}`);
        if (!vivos.size && (!fila.length || parar)) fim(); else andar();
      });
    }
    if (!vivos.size && !fila.length) fim();
  };
  andar();
});
console.log(`${lote}: ${js.length} comandos, ${ruins} fora do esperado, ${fila.length} não lançados, ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(ruins || fila.length ? 1 : 0);
