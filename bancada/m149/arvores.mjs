// Monta as árvores das três contas em bancada/m149/arvores (fora do git), com as sondas da F144 (comum.mjs e editor-falso.mjs de origin/aud/f144-navegador).
// Conta 1: V, A (preparar-pista), B (+ reuso-editor), D (+ grade-fina). Conta 3: P, C e os dois meios: N (C sem comparar e sem guardar o chão) e S (C sem comparar, guardando).
// uso: node arvores.mjs <sha da mescla A+B> <árvore da mescla A+B+grade>
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REFS, servir } from "./arvores/comum.mjs";
const [ab, abd] = process.argv.slice(2), raiz = path.join(import.meta.dirname, "arvores");
Object.assign(REFS, { A: "origin/pr/preparar-pista", B: ab, D: abd, N: "ba4cb599", S: "ba4cb599" });
const lados = ["V", "A", "B", "D", "P", "N", "S", "C"], srv = await servir(lados);
const trocar = (s, de, para) => { if (s.split(de).length !== 2) throw new Error("não achei 1x: " + de); return s.replace(de, () => para); };
for (const x of lados) for (const n of execFileSync("git", ["ls-tree", "-r", "--full-tree", "--name-only", REFS[x]], { encoding: "utf8", windowsHide: true }).split("\n").filter((n) => /\.js$/.test(n) && !n.includes("/"))) {
  let s = await (await fetch(`${srv.origem}/${x}/${n}`)).text();
  if (n === "editor.js") s += "\nexport const E = { quadro, abrirEditor, sair: sairDaConstrucao, reanalisar: () => reanalisar(), testar,\n  soltar: { ultimoDesenho() { ultimoDesenho = { chave: \"\", quando: 0, analise: null }; }, paresGuardados() { paresGuardados = { analise: null, id: null, pares: [] }; }, analise() { analise = null; }, camadasDoEditor() { camadasDoEditor = fazerCamadas(); } } };\n";
  if (n === "blocos.js" && "PNSC".includes(x)) {
    s = trocar(s, "function ladosDasParedes(", "function ladosDasParedes(...a) { const t = G.ms(), m = G.bytes(); const r = lados0(...a); G.soma('lados', G.ms() - t); G.soma('ladosBytes', G.bytes() - m); return r; }\nfunction lados0(");
    if (x === "P") s = trocar(s, "  const preparados = new Map();\n  const dentro = (x, y, q)", "  G.marca('grade'); G.n.refeitos = paredes.length;\n  const preparados = new Map();\n  const dentro = (x, y, q)");
    else {
      s = trocar(s, "function ladosQueFicaram(", "function ladosQueFicaram(...a) { const t = G.ms(), m = G.bytes(); const r = ficaram0(...a); G.soma('comparar', G.ms() - t); G.soma('compararBytes', G.bytes() - m); G.n.desistiu = r === null ? 1 : 0; return r; }\nfunction ficaram0(");
      s = trocar(s, "  const preparados = new Map();\n  const dentro = (x, y, q)", "  G.marca('grade'); G.n.refeitos = prontos ? faltam.length / 2 : paredes.length;\n  const preparados = new Map();\n  const dentro = (x, y, q)");
      s = trocar(s, "  if (mexeram.length > paredes.length) return null;", "  G.n.mexeram = mexeram.length;\n  if (mexeram.length > paredes.length) return null;");
      if (x !== "C") s = trocar(s, "const prontos = anterior && anterior.pista.ladoDasParedes ?", "const prontos = false && anterior ?");
      if (x === "N") s = trocar(s, "return { ok: erros.length === 0, pista, chaoDosBlocos, erros,", "return { ok: erros.length === 0, pista, erros,");
    }
    const g = x === "P" ? "  // (uma grade das paredes, para olhar só as perto)\n" : "  // (uma grade das paredes, para olhar só as perto; com lados prontos, só as\n";
    s = trocar(s, g, "  G.marca('comeco');\n" + g);
  }
  const a = path.join(raiz, x, n); mkdirSync(path.dirname(a), { recursive: true }); writeFileSync(a, s);
}
srv.fechar();
// (o Testar do editor de mentira passa a ser o do roteiro)
writeFileSync(path.join(raiz, "falso.mjs"), trocar(readFileSync(path.join(raiz, "falso-original.mjs"), "utf8"), `aoTestar: () => "não abre aqui"`, "aoTestar: (...a) => globalThis.aoTestarM149(...a)"));
// (o da conta 3 não calcula o hash do desenho: não entra na medida e era quase todo o tempo do processo)
const falso = readFileSync(path.join(raiz, "falso.mjs"), "utf8"), nota = falso.split("\n").find((l) => l.startsWith("const nota = "));
const semTracado = trocar(falso, "function (...v) { this.h.update(m + v.map((x) => (x && x.__h ? x.__h() : x)).join()); };", "function () {};");
writeFileSync(path.join(raiz, "falso-sem-hash.mjs"), trocar(semTracado, nota, "const nota = () => {};"));
console.log("árvores:", lados.join(" "));
