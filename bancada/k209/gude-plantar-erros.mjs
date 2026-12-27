import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const raiz = path.resolve(import.meta.dirname, "../..");
const base = path.join(raiz, "k209-arvores/v300");
const saidaDir = path.join(raiz, "bancada/k209/dados");
fs.mkdirSync(saidaDir, { recursive: true });

const erros = [
  {
    id: "E1-sem-vizinhas",
    de: "        if (celulas.has(ce) || celulas.has(cd)) prontos[i] = undefined;",
    para: "        if (false && (celulas.has(ce) || celulas.has(cd))) prontos[i] = undefined;",
  },
  {
    id: "E2-paredes-diferentes",
    de: "    const iguais = !!(chao && chaoA && mesmosValores(minhas, delas) && mesmosValores(chao.pisos, chaoA.pisos) && mesmosValores(chao.miolos, chaoA.miolos));",
    para: "    const iguais = !!(chao && chaoA && l.length === a.length && mesmosValores(chao.pisos, chaoA.pisos) && mesmosValores(chao.miolos, chaoA.miolos));",
  },
  {
    id: "E3-sem-lugar-antigo",
    de: "      for (const w of delas) mudadas.push(w);",
    para: "      for (const w of []) mudadas.push(w);",
  },
  {
    id: "E4-indice-global",
    de: "      for (let k = 0; k < l.length; k++) prontos[l[k]] = antes.ladoDasParedes[a[k]];",
    para: "      for (let k = 0; k < l.length; k++) prontos[l[k]] = antes.ladoDasParedes[l[k]];",
  },
];

function copiarCandidata(dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  for (const nome of fs.readdirSync(raiz)) {
    if ([".git", "bancada", "k209-arvores", "node_modules"].includes(nome)) continue;
    const de = path.join(raiz, nome), para = path.join(dest, nome);
    fs.cpSync(de, para, { recursive: true });
  }
}

const resultados = [];
for (const erro of erros) {
  const dest = path.join(raiz, "k209-arvores", erro.id);
  copiarCandidata(dest);
  const arq = path.join(dest, "blocos.js");
  const txt = fs.readFileSync(arq, "utf8");
  if (!txt.includes(erro.de)) {
    resultados.push({ id: erro.id, acusou: false, motivo: "trecho nao encontrado" });
    continue;
  }
  fs.writeFileSync(arq, txt.replace(erro.de, erro.para));
  const r = spawnSync(process.execPath, [path.join(raiz, "bancada/k209/gude-provar-montagem.mjs"), base, dest, "", "2409"], { encoding: "utf8" });
  const acusou = r.status !== 0;
  resultados.push({ id: erro.id, acusou, status: r.status, out: (r.stdout || "").trim().split("\n").at(-1) });
  console.log(JSON.stringify(resultados.at(-1)));
}

const linha = { plantados: resultados.length, acusados: resultados.filter((x) => x.acusou).length, resultados };
fs.writeFileSync(path.join(saidaDir, "erros-plantados.json"), JSON.stringify(linha, null, 2));
console.log(JSON.stringify(linha));
if (linha.acusados !== linha.plantados) process.exit(1);
