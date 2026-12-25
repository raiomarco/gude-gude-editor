// P181: consolida dados-medida/partes/*.json em dados-medida/<grupo>.jsonl e imprime o resumo completo.
// uso (na raiz do repo): node bancada/p181/resumo.mjs
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const DADOS = path.join(aqui, "dados-medida");
const PARTES = path.join(DADOS, "partes");

const ESPERADO = {
  "fisica": 17,
  "fisica-controle": 1,
  "ciclos-cheia": 22,
  "ciclos-sorteio": 22,
  "ciclos-nunca": 22,
  "ciclos-controle": 4,
  "celulas": 22,
  "celulas-controle": 5,
  "pas-sorteio": 1,
  "pas-sorteio-controle": 2,
  "j169-junta": 1,
  "j169-junta-controle": 1,
  "j169": 1,
  "j169-controle": 1,
  "f147-prova": 85,
  "f147-fisica": 4,
  "f147-dirigidos": 1,
  "f147-controle": 14,
  "corridas": 10,
  "corridas-controle": 1,
  "tecla": 81,
  "tecla-controle": 19,
  "codigos": 22,
  "codigos-aparadas": 3,
  "codigos-controle": 3,
};

mkdirSync(DADOS, { recursive: true });
const porGrupo = new Map();
if (existsSync(PARTES)) {
  for (const f of readdirSync(PARTES).filter((x) => x.endsWith(".json")).sort()) {
    const reg = JSON.parse(readFileSync(path.join(PARTES, f), "utf8"));
    const l = porGrupo.get(reg.grupo) ?? [];
    l.push(reg);
    porGrupo.set(reg.grupo, l);
  }
}

for (const [grupo, lista] of porGrupo) {
  writeFileSync(path.join(DADOS, `${grupo}.jsonl`), lista.map((x) => JSON.stringify(x)).join("\n") + "\n");
}

let falhas = 0;
const linhas = [];
for (const [grupo, esp] of Object.entries(ESPERADO)) {
  const l = porGrupo.get(grupo) ?? [];
  const ok = l.filter((x) => x.ok).length;
  const ruins = l.filter((x) => !x.ok);
  let detalhe = "";

  if (grupo === "fisica") {
    const iguais = l.reduce((t, x) => t + (x.texto.match(/^IGUAL/gm) || []).length, 0);
    const difs = l.reduce((t, x) => t + (x.texto.match(/^DIFERENTE/gm) || []).length, 0);
    detalhe = `casos iguais=${iguais}/57 diferentes=${difs}`;
    if (iguais !== 57 || difs !== 0) falhas++;
  } else if (grupo.startsWith("ciclos-")) {
    const js = l.map((x) => { try { return JSON.parse(x.texto.split("\n").at(-1)); } catch { return null; } }).filter(Boolean);
    const iguais = js.filter((j) => j.resultado === "IGUAL").length;
    const difs = js.filter((j) => j.resultado === "DIFERENTE").length;
    const passos = js.reduce((t, j) => t + (j.passos || 0), 0);
    const comparacoes = js.reduce((t, j) => t + (j.comparacoes || 0), 0);
    const confirmadas = js.reduce((t, j) => t + (j.confirmadas || 0), 0);
    const duasParcial = js.reduce((t, j) => t + (j.passosDuasParcial || 0), 0);
    detalhe = `iguais=${iguais} diferentes=${difs} passos=${passos} comp=${comparacoes} conf=${confirmadas} duasParcial=${duasParcial}`;
  } else if (grupo.startsWith("celulas")) {
    const js = l.map((x) => { try { return JSON.parse(x.texto.split("\n").at(-1)); } catch { return null; } }).filter(Boolean);
    const iguais = js.filter((j) => j.resultado === "IGUAL").length;
    const difs = js.filter((j) => j.resultado === "DIFERENTE").length;
    const celulas = js.reduce((t, j) => t + (j.celulas || 0), 0);
    const confirmadas = js.reduce((t, j) => t + (j.confirmadas || 0), 0);
    detalhe = `iguais=${iguais} diferentes=${difs} celulas=${celulas} confirmadas=${confirmadas}`;
  } else if (grupo.startsWith("j169")) {
    const m = l[0]?.texto.match(/JUNTA: (\d+)\/(\d+)/);
    const acusou = (l[0]?.texto.match(/^ACUSOU/gm) || []).length;
    const naoAcusou = (l[0]?.texto.match(/^NÃO ACUSOU/gm) || []).length;
    if (!grupo.endsWith("-controle")) {
      detalhe = m ? `JUNTA ${m[1]}/${m[2]}` : "sem linha JUNTA";
      if (!m || m[1] !== "60" || m[2] !== "60") falhas++;
    } else {
      detalhe = `acusou=${acusou}/13 naoAcusou=${naoAcusou}`;
      if (acusou !== 13 || naoAcusou !== 0) falhas++;
    }
  } else if (grupo.startsWith("pas-sorteio")) {
    detalhe = l.map((x) => `${x.nome}: ${x.texto}`).join(" | ");
  } else {
    const js = l.flatMap((x) => (x.texto || "").split("\n").filter((q) => q.startsWith("{")).map((q) => { try { return JSON.parse(q); } catch { return null; } })).filter(Boolean);
    const extra = {};
    for (const r of js) for (const k of ["linhas", "eventos", "quadros", "sequencias", "passos", "corridas", "contas", "codigos", "leituras", "diferentes", "casos", "reprovados"]) {
      if (typeof r[k] === "number") extra[k] = (extra[k] || 0) + r[k];
    }
    detalhe = JSON.stringify(extra);
  }

  if (l.length !== esp || ruins.length) falhas++;
  const status = l.length === esp && !ruins.length ? "OK" : "FALHA";
  linhas.push(`${status.padEnd(5)} ${grupo.padEnd(22)} ${String(ok).padStart(3)}/${String(esp).padStart(3)} (rodados ${l.length}) | ${detalhe}`);
  for (const r of ruins.slice(0, 5)) {
    linhas.push(`   ! ${r.nome} codigo=${r.codigo} (esp=${r.esperado}): ${(r.texto || r.erro || "").slice(-260)}`);
  }
}

const saida = linhas.join("\n") + "\n";
writeFileSync(path.join(DADOS, "resumo.txt"), saida);
process.stdout.write(saida);
process.exit(falhas ? 1 : 0);
