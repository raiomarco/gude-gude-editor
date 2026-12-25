// F179: roda de novo as provas antigas da tecla segurada (p174/f149 e p174/f151) apontando a candidata
// para v297/tecla-barra, comparando contra v2.97 (d0b95eca).
// Extrai os roteiros de origin/aud/p174 para bancada/f179/arvores/p174 (ignorado pelo git).
// uso: node bancada/f179/antigas.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const base = fileURLToPath(new URL("arvores/p174/", import.meta.url));
const shaC = execFileSync("git", ["rev-parse", "--short=8", "v297/tecla-barra"], { cwd: repo, encoding: "utf8" }).trim();

rmSync(base, { recursive: true, force: true });
mkdirSync(base, { recursive: true });
const arquivos = [
  "bancada/p174/normal.mjs",
  "bancada/p174/tela.mjs",
  "bancada/p174/f149/arvores.mjs",
  "bancada/p174/f149/dom.mjs",
  "bancada/p174/f149/dirigido.mjs",
  "bancada/p174/f149/simular.mjs",
  "bancada/p174/f149/prova.mjs",
  "bancada/p174/f151/arvores.mjs",
  "bancada/p174/f151/carregar.mjs",
  "bancada/p174/f151/simular.mjs",
  "bancada/p174/f151/prova.mjs",
];
execFileSync("tar", ["-x", "-C", base], {
  input: execFileSync("git", ["archive", "origin/aud/p174", "--", ...arquivos], { cwd: repo, maxBuffer: 1 << 28 }),
  maxBuffer: 1 << 28,
});
// Também precisa dos módulos raiz de bancada/ e das pistas-teste e pistas-estresse
for (const caminho of ["bancada/pistas-teste", "bancada/pistas-estresse", ":(glob)bancada/*.mjs"]) {
  execFileSync("tar", ["-x", "-C", base], {
    input: execFileSync("git", ["archive", "HEAD", "--", caminho], { cwd: repo, maxBuffer: 1 << 28 }),
    maxBuffer: 1 << 28,
  });
}

// Aponta REFS.C (f149) e REFS.D (f151) para v297/tecla-barra e repo para o repo real
const ajustarArvores = (rel, trocaRef) => {
  const p = base + rel;
  let s = readFileSync(p, "utf8");
  s = s.replace(trocaRef[0], trocaRef[1]);
  s = s.replace(/new URL\("\.\.\/\.\.\/\.\.\/", import\.meta\.url\)/g, JSON.stringify("file://" + repo));
  writeFileSync(p, s);
};
ajustarArvores("bancada/p174/f149/arvores.mjs", [/C: "[0-9a-f]+"/, `C: "${shaC}"`]);
ajustarArvores("bancada/p174/f151/arvores.mjs", [/D: "[0-9a-f]+"/, `D: "${shaC}"`]);

// f149/arvores.mjs e f151/arvores.mjs esperam strings exatas nos ERROS de controle; como só rodamos V e C/D,
// desativamos os ERROS antigos só na geração da árvore local (nossos controles E1..E5 são provados em f179/prova.mjs).
for (const rel of ["bancada/p174/f149/arvores.mjs", "bancada/p174/f151/arvores.mjs"]) {
  const p = base + rel;
  let s = readFileSync(p, "utf8");
  s = s.replace(/for \(const \[e,[^\n]+of Object\.entries\(ERROS\)\) \{[^\n]*\}/, "for (const e of []) {}");
  s = s.replace(/export const NOMES = \[\.\.\.Object\.keys\(REFS\), \.\.\.Object\.keys\(ERROS\)\];/, "export const NOMES = [...Object.keys(REFS)];");
  writeFileSync(p, s);
}

const rodar = (cmd, args) => {
  console.log(">>>", cmd, args.join(" "));
  const r = spawnSync(cmd, args, { cwd: repo, encoding: "utf8", stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const p174 = base + "bancada/p174/";
rodar(process.execPath, [p174 + "f149/arvores.mjs"]);
rodar(process.execPath, [p174 + "f149/dirigido.mjs", "V", "cima1"]);
rodar(process.execPath, [p174 + "f149/dirigido.mjs", "C", "cima1"]);
rodar(process.execPath, [p174 + "f149/prova.mjs", "C", "cima1,cima2,pecas-v25,botao-e-porta,portal-e-encontro,bumper-e-caixa,canhoes-8", "179", "10"]);

rodar(process.execPath, [p174 + "f151/arvores.mjs"]);
rodar(process.execPath, [p174 + "f151/prova.mjs", "D", "cima1,cima2,pecas-v25,botao-e-porta,portal-e-encontro,bumper-e-caixa,canhoes-8", "179", "10"]);
console.log("ANTIGAS_OK shaC=" + shaC);
