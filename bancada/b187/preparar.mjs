// B187: prepara as árvores em <tmpdir>/gude-b187 para as provas de modo batalha.
// uso (na raiz do repo): node bancada/b187/preparar.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

export const BASE_SHA = "d0b95eca";
export const NOVA_SHA = "d9377623";
export const TMP = process.env.B187_TMP || path.join(os.tmpdir(), "gude-b187");

const aqui = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(aqui, "../..");

const TOCOS_WORKER = {
  "marca.js": "",
  "bolinhas.js": "export const CORES = {};\n",
  "desenho.js": "const n = () => {};\nexport const VISUAL_PADRAO = {}; export const paletaDoTema = () => ({ terreno: [0, 0, 0], paredeTopo: [0, 0, 0] });\nexport { n as criarDesenho, n as desenharBandeira, n as desenharBotoesEPortasSimples, n as desenharFaixasDaChegada, n as desenharFunilSimples, n as desenharPortaisSimples, n as desenharQuadro, n as desenharSoltosSimples, n as esquecerDesenhosProntos };\n",
  "editor.js": "const n = () => {};\nexport const fazerCamadas = () => () => null; export const caminhosDaPista = () => ({}); export const temMudancaSemCodigo = () => false;\nexport { n as abrirEditor, n as desenharCanhaoSimples, n as desenharChaoDaPista, n as desenharParedesDaPista };\n",
  "package.json": '{ "type": "module" }\n',
};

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
  assert.equal(s.split(de).length, 2, `${dir}/${arq}: trecho não encontrado exatamente 1 vez:\n${de}`);
  writeFileSync(f, s.replace(de, () => para));
}

function copiar(origem, dest) {
  rmSync(dest, { recursive: true, force: true });
  cpSync(origem, dest, { recursive: true });
}

function aplicarTocosWorker(dir) {
  for (const [f, t] of Object.entries(TOCOS_WORKER)) writeFileSync(path.join(dir, f), t);
  const e = path.join(dir, "externo.js");
  writeFileSync(e, readFileSync(e, "utf8") + "\nglobalThis.__ponte = { aoTestar };\n");
}

function exportarGrade(dir) {
  const f = path.join(dir, "fisica.js");
  const s = readFileSync(f, "utf8");
  if (s.includes("function indiceDaCelula(")) {
    writeFileSync(f, s + "\nexport { indiceDaCelula as _indiceDaCelula, celula as _celula, confirmarCelula as _confirmarCelula, refazerCelula as _refazerCelula };\n");
  } else {
    writeFileSync(f, s + "\nexport { celula as _celula };\n");
  }
}

export function prepararTudo() {
  mkdirSync(TMP, { recursive: true });

  // Árvores base e candidata (intactas para física/arena)
  extrair(BASE_SHA, path.join(TMP, "V"));
  extrair(NOVA_SHA, path.join(TMP, "N"));

  // Candidata sem o PR batalha-vetor (restaura o vetor compartilhado da v2.97)
  copiar(path.join(TMP, "N"), path.join(TMP, "N-sem-bv"));
  trocar(
    path.join(TMP, "N-sem-bv"),
    "fisica.js",
    "if (sim.batalha) { sim.batalha.empurrar(b, b.corpo.linvel()); continue; }",
    "if (sim.batalha) { sim.batalha.empurrar(b, v0 || velocidadeEm(b.corpo, leitura)); continue; }",
  );

  // Controle plantado (arena): 1 célula de piso errada em fisica.js
  // Marca a primeira célula fora do piso visitada por uma bolinha como tendo piso=1,
  // impedindo que essa bolinha caia na borda naquele passo.
  copiar(path.join(TMP, "N"), path.join(TMP, "N-ctrl-celula"));
  trocar(
    path.join(TMP, "N-ctrl-celula"),
    "fisica.js",
    "const noPiso = sim.celulas && (celula(sim.celulas, b.x, b.y, sim) & 1);",
    "let _vCel = sim.celulas ? celula(sim.celulas, b.x, b.y, sim) : 0; if (sim.celulas && !(_vCel & 1) && !sim._ctrlCelulaUsada && !emCimaDoPiso(sim, b.x, b.y)) { sim._ctrlCelulaUsada = { passo: sim.passos, id: b.id, x: b.x, y: b.y }; _vCel |= 1; } const noPiso = sim.celulas && (_vCel & 1);",
  );

  // Árvores com inspeção interna de células (para a prova de grade adiada)
  copiar(path.join(TMP, "V"), path.join(TMP, "G-V"));
  exportarGrade(path.join(TMP, "G-V"));
  copiar(path.join(TMP, "N"), path.join(TMP, "G-N"));
  exportarGrade(path.join(TMP, "G-N"));

  // Controle plantado na grade: corrompe exatamente 1 célula (inverte o bit de piso na primeira célula com valor > 0)
  copiar(path.join(TMP, "G-N"), path.join(TMP, "G-N-ctrl-celula"));
  trocar(
    path.join(TMP, "G-N-ctrl-celula"),
    "fisica.js",
    "const valores = new Uint32Array(blocos.size * CELULAS_POR_BLOCO);",
    "const valores = new Uint32Array(blocos.size * CELULAS_POR_BLOCO); let _ctrlCelPlantada = false;",
  );
  trocar(
    path.join(TMP, "G-N-ctrl-celula"),
    "fisica.js",
    "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;",
    "let _valCel = ((achada + 1) << 1) | temPiso; if (!_ctrlCelPlantada && _valCel > 0) { _ctrlCelPlantada = true; _valCel ^= 1; } valores[base + deslocamento + i - i0] = _valCel;",
  );
  trocar(
    path.join(TMP, "G-N-ctrl-celula"),
    "fisica.js",
    "c.valores[k] = valor;",
    "c.valores[k] = (!c._ctrlConfPlantada && valor > 0) ? (c._ctrlConfPlantada = true, valor ^ 1) : valor;",
  );

  // Árvores para a prova do Worker em Node (com externo.js real + tocos de desenho/editor)
  copiar(path.join(TMP, "V"), path.join(TMP, "W-V"));
  aplicarTocosWorker(path.join(TMP, "W-V"));

  copiar(path.join(TMP, "N"), path.join(TMP, "W-N"));
  aplicarTocosWorker(path.join(TMP, "W-N"));

  copiar(path.join(TMP, "N-sem-bv"), path.join(TMP, "W-N-sem-bv"));
  aplicarTocosWorker(path.join(TMP, "W-N-sem-bv"));

  // Controle plantado no Worker: continuarBatalhaNaPagina reproduz passos - 1 (desalinhamento de 1 passo)
  copiar(path.join(TMP, "W-N"), path.join(TMP, "W-N-ctrl-transicao"));
  trocar(
    path.join(TMP, "W-N-ctrl-transicao"),
    "externo.js",
    "for (let i = 0; i < passos; i++) {",
    "for (let i = 0; i < Math.max(0, passos - 1); i++) {",
  );

  return TMP;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = prepararTudo();
  console.log("B187 preparado em", dir);
}
