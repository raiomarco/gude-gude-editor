// N146: as versões comparadas, lidas do git. Nada é extraído para o disco: cada arquivo sai de `git show <sha>:<arquivo>`.
// uso: node bancada/n146/arvores.mjs   (confere que as quatro versões existem aqui e que as sondas entram nelas; menos de 5 s)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { extname } from "node:path";
const repo = fileURLToPath(new URL("../../", import.meta.url)), git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
// V = a base da frente; C = a candidata dela
export const REFS = {
  F146: { V: "d0b95eca", C: "9a5d6bb0" },   // v2.97 | v297/biblioteca-uma
  F147: { V: "16e03bc9", C: "7bf0bd0a" },   // pr/reuso-editor | v297/montagem-guardada-2
};
export const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png" };
// A mesma sonda em todas as versões, no fim do editor.js: conta montagens, cronometra a análise e o quadro e abre as variáveis do módulo.
const SONDA = `
function montarPista(d, o) { F.montagens++; const t = performance.now(); try { return montarDeVerdade(d, o); } finally { F.msMontar = performance.now() - t; } }
{
  const _re = reanalisar, _rapido = reanalisarRapido, _quadro = quadro;
  const queimar = () => { if (F.atraso) { const a = performance.now(); while (performance.now() - a < F.atraso); } };
  reanalisar = function () { const t = performance.now(); try { return _re(); } finally { queimar(); F.reanalisou(performance.now() - t); } };
  reanalisarRapido = function () { if (F.evento) F.evento.comEncontros = msDosEncontros < 8; try { return _rapido(); } finally { queimar(); } };
  quadro = function (agora) {
    const ini = performance.now(), antes = ultimoDesenho; _quadro(agora);
    const pintou = ultimoDesenho !== antes; F.quadros.push([agora, performance.now() - ini, pintou]);
    if (!pintou) return;
    if (F.pixel) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#ff00ff"; ctx.fillRect(tela.width >> 3, tela.height >> 1, 1, 1); ctx.restore(); }
    F.pintou(tela);
  };
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  window.n146 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    // F146: tira a peça do meio (abre um vão para o ímã) e deixa a câmera no vão, como em bancada/f146/navegador.mjs. Tira também o fim das pistas de 200: não caberia peça nova.
    abrirComVao(def, B) {
      const d = JSON.parse(JSON.stringify(def)); if (B.emSequencia(d.blocos)) d.blocos = B.encadear(d.blocos);
      d.blocos = d.blocos.slice(0, 196).map((b, i) => ({ ...b, id: i + 1 })); d.blocos.splice(d.blocos.length >> 1, 1); this.abrir(d);
      const k = conexoesDoBloco(rascunho.blocos[(rascunho.blocos.length >> 1) - 1]); cam.zoom = 0.45; [cam.x, cam.y] = (k.saida || k.entrada || { p: [0, 0] }).p;
    },
    escolher(k, n) { const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))], c = infoDe(b.id).caixa; marcados = new Set([b.id]); mostrarPainel(); cam.zoom = 0.45; cam.x = (c.x1 + c.x2) / 2 + 300; cam.y = (c.y1 + c.y2) / 2; return b.id; },
    meio() { const r = tela.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; },
    estado() { return JSON.stringify([rascunho.nome, rascunho.tema, rascunho.blocos, historico.length, refeitos.length, analise.erros.map((e) => e.texto), analise.avisos.map((e) => e.texto), document.getElementById("ed-situacao").textContent]); },
    blocos() { return JSON.stringify(rascunho.blocos); },
    montarAToa() { montarDeVerdade(rascunho, { quantas: 1000, campo: TAMANHO_DO_CAMPO }); },   // (Q161: aquece sem mexer em nada nem contar)
    esquecer(guardar) { if (guardar && montagemCompleta) F.presas = [montagemCompleta.analise, F.presas?.[0]]; montagemCompleta = null; },   // (Q161: a próxima análise monta, mesmo na candidata)
    get arrastando() { return document.body.classList.contains("ed-soltando"); },
  };
}
`;
export function sondar(texto) {
  const t = texto.replace(/^(import \{[^;]*?)\bmontarPista\b(?=[^;]*from "\.\/blocos\.js";)/m, "$1montarPista as montarDeVerdade");
  assert.notEqual(t, texto, "não achei o import de montarPista");
  for (const f of ["reanalisar", "reanalisarRapido", "quadro", "conexoesDoBloco", "infoDe"]) assert(new RegExp(`(function|const|let) ${f}\\b|\\b${f}\\b,`).test(t), `editor.js sem ${f}`);
  return t + SONDA;
}
// chave "F146/V/editor.js" → bytes
export function ler(frentes) {
  const m = new Map();
  for (const f of frentes) for (const [lado, sha] of Object.entries(REFS[f])) for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", sha).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) {
    const corpo = git("show", `${sha}:${nome}`); m.set(`${f}/${lado}/${nome}`, nome === "editor.js" ? Buffer.from(sondar(corpo.toString("utf8"))) : corpo);
  }
  return m;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [f, l] of Object.entries(REFS)) for (const [lado, sha] of Object.entries(l)) { sondar(git("show", `${sha}:editor.js`).toString("utf8")); console.log(f, lado, git("log", "-1", "--format=%h %s", sha).toString().trim(), "| sonda ok"); }
  for (const [f, { V, C }] of Object.entries(REFS)) console.log(f, "muda:", git("diff", "--stat", V, C).toString().trim().split("\n").join(" ·"));
}
