// P174: prepara as árvores em /tmp/gude-p174 e as árvores com sondas de f147-v297, f149 e f151.
// uso (na raiz do repo): node bancada/p174/preparar.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BASE_SHA = "d0b95eca";
export const NOVA_SHA = "0a2a5e7d";
export const TMP = "/tmp/gude-p174";
const aqui = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(aqui, "../..");

function extrair(sha, dest) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  const tar = execFileSync("git", ["archive", sha], { cwd: repo, maxBuffer: 1 << 28 });
  execFileSync("tar", ["-xf", "-"], { cwd: dest, input: tar, maxBuffer: 1 << 28 });
  writeFileSync(path.join(dest, "package.json"), '{"type":"module"}\n');
}

function trocar(dir, arq, de, para) {
  const f = path.join(dir, arq);
  const s = readFileSync(f, "utf8");
  assert.equal(s.split(de).length, 2, `${dir}/${arq}: "${de}" deveria aparecer exatamente 1 vez`);
  writeFileSync(f, s.replace(de, () => para));
}

function plantar(nome, ...trocas) {
  const dest = path.join(TMP, nome);
  rmSync(dest, { recursive: true, force: true });
  cpSync(path.join(TMP, "N"), dest, { recursive: true });
  for (const [arq, de, para] of trocas) trocar(dest, arq, de, para);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(TMP, { recursive: true });
  extrair(BASE_SHA, path.join(TMP, "V"));
  extrair(NOVA_SHA, path.join(TMP, "N"));

  // Controles plantados na árvore nova (0a2a5e7d):
  // K1: sem conferência de campo (para codigos)
  plantar("N-K1", [
    "blocos.js",
    "if (campo && (pista.caixa.x2 - pista.caixa.x1 > campo || pista.caixa.y2 - pista.caixa.y1 > campo)) {",
    "if (false && (pista.caixa.x2 - pista.caixa.x1 > campo || pista.caixa.y2 - pista.caixa.y1 > campo)) {",
  ]);
  // K2: sem cascas no formato 9 (para codigos)
  plantar("N-K2", [
    "codigo.js",
    "const cascas = correntesDaOrdem(blocos).length === blocos.length - 1 ? [] : cascasDosBlocos(blocos);",
    "const cascas = [];",
  ], [
    "codigo.js",
    "function tentar9(blocos, con, nome, quem, tema, modo, cascas = cascasDosBlocos(blocos)) {",
    "function tentar9(blocos, con, nome, quem, tema, modo, cascas = []) {",
  ]);
  // K3: atrito 0.30001 (para física 57 casos e ciclos modo nunca)
  plantar("N-K3", [
    "fisica.js",
    "atrito: 0.3,",
    "atrito: 0.30001,",
  ]);
  // K4: célula errada na grade preenchida em fatias (para ciclos modo sorteio)
  plantar("N-K4", [
    "fisica.js",
    "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;",
    "valores[base + deslocamento + i - i0] = !c.plantada && (c.plantada = true) ? ((achada + 2) << 1) | 1 : ((achada + 1) << 1) | temPiso;",
  ]);

  // Preparar árvores com sondas do editor
  for (const sub of ["f147-v297", "f149", "f151"]) {
    execFileSync(process.execPath, [path.join(aqui, sub, "arvores.mjs")], { cwd: repo, stdio: "inherit" });
  }
  // Preparar lista de 17 unidades dos 57 casos da física
  execFileSync(process.execPath, [
    path.join(aqui, "lista-fisica.mjs"),
    path.join(TMP, "N"),
    "N",
    path.join(TMP, "lista-fisica.json"),
    path.join(TMP, "partes-fisica"),
  ], { cwd: repo, stdio: "inherit" });

  console.log("P174 preparado em", TMP);
}
