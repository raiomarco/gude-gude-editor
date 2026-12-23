// F145: monta as árvores que os roteiros comparam. Cada roteiro chama preparar(); a primeira chamada faz, as outras só usam.
//   V e V2 = v2.97 (duas cópias: a diferença entre elas é o ruído) • A = setas-caixa (a base) • S = 1º commit, sem cache • R = 2º commit, com reuso
//   B = a S com o conserto da borda (a que fica)
//   mut-* = cópias da R (ou da S) com UM erro de propósito
// uso direto: node bancada/f145/arvores.mjs [pasta]
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
export const COMMITS = { V: "d0b95eca", V2: "d0b95eca", A: "f3e4ad08", S: "32cb1bec", B: "da24db76", R: "3a6d6563" };
// nome: [árvore de partida, trecho, troca, o erro]
export const MUTANTES = {
  "mut-vizinha": ["R", "if (ponto) ponto[2] = z; else pontos.set(", "if (!ponto) pontos.set(", "a zona seguinte não toma a direção do ponto que divide com a primeira"],
  "mut-iz": ["R", "if (ponto) ponto[2] = z; else", "if (ponto) { ponto[2] = z; ponto[3] = iz; } else", "o ponto dividido leva o índice da última zona, não o da primeira"],
  "mut-iz-velho": ["R", "antes[iz] : { poligono, pontos: pontosNaZona(poligono) }", "antes[iz] : (antes.find((q) => q && mesmoPoligono(q.poligono, poligono)) || { poligono, pontos: pontosNaZona(poligono), iz })", "o índice da zona fica guardado com os pontos", ["[x, y, z, iz]);\n    }", "[x, y, z, pontosDasZonas[iz].iz]);\n    }"]],
  "mut-direcao-velha": ["R", "antes[iz] : { poligono, pontos: pontosNaZona(poligono) }", "antes[iz] : { poligono, pontos: pontosNaZona(poligono), z: analise.pista.zonas[iz] }", "a direção sai da zona guardada, não da de agora", ["analise.pista.zonas.forEach((z, iz) => {\n    for (const [x, y]", "analise.pista.zonas.forEach((_, iz) => {\n    const z = pontosDasZonas[iz].z;\n    for (const [x, y]"]],
  "mut-so-x": ["R", " && Object.is(q[1], b[i][1])", "", "não vê a zona que só andou na vertical"],
  "mut-zero": ["R", "Object.is(q[0], b[i][0]) && Object.is(q[1], b[i][1])", "q[0] === b[i][0] && q[1] === b[i][1]", "trata -0 e 0 como o mesmo número"],
  "mut-chave": ["S", "(x / e) * 65536 + y / e", "(x / e) * 8 + y / e", "a chave numérica junta pontos diferentes"],
};
const INICIO = "let setasGuardadas = ", FIM = "// ---------- Desenho ----------";
// o trecho das setas do editor.js, tal como está na árvore, num módulo que roda em Node
function modulo(dir) {
  const fonte = readFileSync(path.join(dir, "editor.js"), "utf8"), i = fonte.indexOf(INICIO), f = fonte.indexOf(FIM);
  if (i < 0 || f < i) throw new Error(`${dir}: não achei o trecho das setas`);
  writeFileSync(path.join(dir, "setas-f145.mjs"), `import * as F from "./fisica.js";
import { dentroDoPoligono } from "./blocos.js";
const { direcoesDaPista, direcaoDaZona } = F, chave = { checked: true }, $ = () => chave;
let analise = null, setas = [];
${fonte.slice(i, f)}
export const T = { ligar(v) { chave.checked = v; }, preparar(pista) { analise = pista && { pista }; prepararSetas(); return setas; }, setasDoPulo };
`);
}
export function preparar(pasta = path.join(os.tmpdir(), "gude-f145")) {
  pasta = path.resolve(pasta);
  if (existsSync(path.join(pasta, "pronto"))) return pasta;
  mkdirSync(path.dirname(pasta), { recursive: true });
  const nova = mkdtempSync(pasta + "-");   // (faz ao lado e troca o nome no fim: dois roteiros ao mesmo tempo não se atrapalham)
  for (const [nome, commit] of Object.entries(COMMITS)) {
    const dir = path.join(nova, nome), tar = path.join(nova, nome + ".tar");
    mkdirSync(dir);
    execFileSync("git", ["-C", path.resolve(AQUI, "../.."), "archive", "--format=tar", "-o", tar, commit + ":"]);
    execFileSync("tar", ["-xf", nome + ".tar", "-C", nome], { cwd: nova });
    rmSync(tar);
    modulo(dir);
  }
  for (const [nome, [de, ...resto]] of Object.entries(MUTANTES)) {
    const dir = path.join(nova, nome);
    cpSync(path.join(nova, de), dir, { recursive: true });
    let fonte = readFileSync(path.join(dir, "editor.js"), "utf8");
    for (const [velho, novo] of [[resto[0], resto[1]], ...(resto[3] ? [resto[3]] : [])]) {
      if (fonte.split(velho).length !== 2) throw new Error(`${nome}: trecho não achado: ${velho}`);
      fonte = fonte.replace(velho, () => novo);
    }
    writeFileSync(path.join(dir, "editor.js"), fonte);
    modulo(dir);
  }
  writeFileSync(path.join(nova, "pronto"), JSON.stringify(COMMITS));
  try { renameSync(nova, pasta); } catch (e) { rmSync(nova, { recursive: true, force: true }); if (!existsSync(path.join(pasta, "pronto"))) throw e; }
  return pasta;
}
export const carregar = async (pasta, nome) => (await import(pathToFileURL(path.join(pasta, nome, "setas-f145.mjs")).href)).T;
export const blocosDe = (pasta, nome) => import(pathToFileURL(path.join(pasta, nome, "blocos.js")).href);
export const fisicaDe = (pasta, nome) => import(pathToFileURL(path.join(pasta, nome, "fisica.js")).href);
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(preparar(process.argv[2]));
